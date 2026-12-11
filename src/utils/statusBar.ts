import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';

export const HOSTTECH_STATUS_BAR_COLOR = '#326D75';

let inFlightApply: Promise<void> | null = null;

/**
 * Configures the native StatusBar globally via @capacitor/status-bar:
 * - Visible system status bar (time, Wi-Fi, signal, battery)
 * - App theme teal background (#326D75)
 * - White/light icons and text (Style.Dark)
 * - WebView overlay disabled so app content starts below the status bar
 */
export async function applyHostTechStatusBar(
  backgroundColor: string = HOSTTECH_STATUS_BAR_COLOR
): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;

  if (inFlightApply) {
    return inFlightApply;
  }

  inFlightApply = (async () => {
    try {
      await StatusBar.show();
    } catch {
      // Ignore if unavailable or already shown
    }

    try {
      await StatusBar.setOverlaysWebView({ overlay: false });
    } catch {
      // Android 15+ handles non-overlay insets natively in MainActivity
    }

    try {
      await StatusBar.setBackgroundColor({ color: backgroundColor });
    } catch {
      // Supported on Android <= 14 and iOS; Android 15+ uses native window background
    }

    try {
      // Style.Dark renders light/white status bar icons/text on #326D75 app theme color
      await StatusBar.setStyle({ style: Style.Dark });
    } catch {
      // Ignore on platforms where status bar styling is unsupported
    }
  })().finally(() => {
    inFlightApply = null;
  });

  return inFlightApply;
}
