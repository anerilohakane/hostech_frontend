import React, { useEffect, useRef, useState } from 'react';
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { IonToast } from '@ionic/react';
import { useHistory, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface HistoryStackItem {
  path: string;
  viaPush: boolean;
}

const AUTH_GATE_PATHS = new Set(['/login', '/onboarding', '/register-pg']);

function isWorkspacePath(path: string): boolean {
  return path.startsWith('/admin') || path.startsWith('/resident') || path.startsWith('/vendor');
}

function getParentFallbackPath(currentPath: string): string | null {
  if (currentPath.startsWith('/admin/') && currentPath !== '/admin/dashboard') {
    if (currentPath.startsWith('/admin/residents/')) return '/admin/residents';
    if (currentPath.startsWith('/admin/rooms/')) return '/admin/rooms';
    return '/admin/dashboard';
  }
  if (currentPath.startsWith('/resident/') && currentPath !== '/resident/dashboard') {
    return '/resident/dashboard';
  }
  if (currentPath === '/register-pg' || currentPath === '/reset-password') {
    return '/login';
  }
  if (['/about', '/pricing', '/contact', '/terms', '/privacy', '/refund-policy'].includes(currentPath)) {
    return '/';
  }
  return null;
}

export const GlobalBackButtonHandler: React.FC = () => {
  const history = useHistory();
  const location = useLocation();
  const { user } = useAuth();

  const [showExitToast, setShowExitToast] = useState(false);

  const initialPath = `${location.pathname}${location.search || ''}`;
  const stackRef = useRef<HistoryStackItem[]>([{ path: initialPath, viaPush: false }]);
  const ignoreNextLocationRef = useRef(false);
  const lastBackPressRef = useRef(0);
  const userRef = useRef(user);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  // Keep in-app navigation stack synchronized with React Router pushes, tab switches, and pops
  useEffect(() => {
    const unlisten = history.listen((loc, action) => {
      const nextPath = `${loc.pathname}${loc.search || ''}`;

      if (ignoreNextLocationRef.current) {
        ignoreNextLocationRef.current = false;
        return;
      }

      let stack = stackRef.current;

      // Once logged in inside a workspace, strip pre-auth screens so Back cannot bounce to /login
      if (userRef.current && isWorkspacePath(nextPath)) {
        stack = stack.filter((item) => !AUTH_GATE_PATHS.has(item.path.split('?')[0]));
        stackRef.current = stack;
      }

      const top = stack[stack.length - 1];
      if (top?.path === nextPath) {
        return;
      }

      if (action === 'POP') {
        const prevIdx = stack.length - 2;
        if (prevIdx >= 0 && stack[prevIdx]?.path === nextPath) {
          stack.pop();
        } else if (stack.length > 0) {
          stack[stack.length - 1] = { path: nextPath, viaPush: false };
        } else {
          stack.push({ path: nextPath, viaPush: false });
        }
        return;
      }

      if (action === 'REPLACE') {
        if (nextPath === '/login' || nextPath === '/onboarding') {
          stackRef.current = [{ path: nextPath, viaPush: false }];
          return;
        }
        // Tab bar switches in IonTabs often dispatch REPLACE; preserve previous tab for Back navigation
        if (top && isWorkspacePath(top.path) && isWorkspacePath(nextPath)) {
          stack.push({ path: nextPath, viaPush: false });
          if (stack.length > 30) stack.shift();
          return;
        }
        if (stack.length > 0) {
          stack[stack.length - 1] = { path: nextPath, viaPush: false };
        } else {
          stack.push({ path: nextPath, viaPush: false });
        }
        return;
      }

      // PUSH navigation
      stack.push({ path: nextPath, viaPush: true });
      if (stack.length > 30) stack.shift();
    });

    return () => {
      unlisten();
    };
  }, [history]);

  // Bridge Capacitor App backButton -> Ionic ionBackButton -> Multi-step / Route history / Root exit guard
  useEffect(() => {
    let capListenerHandle: { remove: () => Promise<void> } | null = null;
    let isDisposed = false;

    if (Capacitor.isNativePlatform()) {
      void App.addListener('backButton', () => {
        // Presence of this listener causes AppPlugin.java to dispatch `backbutton` to `document`,
        // which Ionic converts into the prioritized `ionBackButton` event.
      }).then((handle) => {
        if (isDisposed) {
          void handle.remove();
        } else {
          capListenerHandle = handle;
        }
      });
    }

    const handleIonBackButton = (event: Event) => {
      const customEv = event as CustomEvent<{
        register?: (priority: number, handler: () => void | Promise<void>) => void;
      }>;
      if (!customEv.detail?.register) return;

      // Priority 50 runs after Ionic overlays (100) and menus (99), and before default router exit (0)
      customEv.detail.register(50, () => {
        // 1. Allow multi-step screens (RegisterPG steps 2..5, Onboarding slides 2..5) to step back
        const stepEvent = new CustomEvent('hosttech:hardware-back', { cancelable: true });
        window.dispatchEvent(stepEvent);
        if (stepEvent.defaultPrevented) {
          return;
        }

        // 2. Step back one route in our tracked navigation history
        const stack = stackRef.current;
        if (stack.length > 1) {
          const popped = stack.pop();
          const target = stack[stack.length - 1];
          ignoreNextLocationRef.current = true;
          window.setTimeout(() => {
            ignoreNextLocationRef.current = false;
          }, 200);

          if (popped?.viaPush) {
            history.goBack();
          } else {
            history.replace(target.path);
          }
          return;
        }

        // 3. Fallback to logical parent route if user entered a non-root screen directly
        const currentPath = window.location.pathname;
        const fallback = getParentFallbackPath(currentPath);
        if (fallback && fallback !== currentPath) {
          stackRef.current = [{ path: fallback, viaPush: false }];
          ignoreNextLocationRef.current = true;
          window.setTimeout(() => {
            ignoreNextLocationRef.current = false;
          }, 200);
          history.replace(fallback);
          return;
        }

        // 4. Root screen: confirm with second back press within 2 seconds before closing
        const now = Date.now();
        if (now - lastBackPressRef.current < 2000) {
          if (Capacitor.isNativePlatform()) {
            void App.exitApp();
          }
          return;
        }

        lastBackPressRef.current = now;
        setShowExitToast(true);
      });
    };

    document.addEventListener('ionBackButton', handleIonBackButton);

    return () => {
      isDisposed = true;
      document.removeEventListener('ionBackButton', handleIonBackButton);
      if (capListenerHandle) {
        void capListenerHandle.remove();
      }
    };
  }, [history]);

  return (
    <IonToast
      isOpen={showExitToast}
      message="Press back again to exit HostTech"
      duration={2000}
      position="bottom"
      color="dark"
      onDidDismiss={() => setShowExitToast(false)}
    />
  );
};
