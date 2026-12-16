import React, { useEffect } from 'react';
import { Redirect, Route, useLocation } from 'react-router-dom';
import {
  IonApp,
  IonIcon,
  IonLabel,
  IonRouterOutlet,
  IonTabBar,
  IonTabButton,
  IonTabs,
  setupIonicReact,
} from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import {
  homeOutline,
  businessOutline,
  peopleOutline,
  cardOutline,
  chatbubbleEllipsesOutline,
  personCircleOutline,
  moonOutline,
} from 'ionicons/icons';

/* Core CSS required for Ionic components to work properly */
import '@ionic/react/css/core.css';
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';
import '@ionic/react/css/padding.css';
import '@ionic/react/css/float-elements.css';
import '@ionic/react/css/text-alignment.css';
import '@ionic/react/css/text-transformation.css';
import '@ionic/react/css/flex-utils.css';
import '@ionic/react/css/display.css';
import './theme/variables.css';

import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import ResetPassword from './pages/ResetPassword';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminPayments from './pages/admin/AdminPayments';
import AdminResidents from './pages/admin/AdminResidents';
import AdminRooms from './pages/admin/AdminRooms';
import AdminComplaints from './pages/admin/AdminComplaints';
import AdminReports from './pages/admin/AdminReports';
import AdminAttendance from './pages/admin/AdminAttendance';
import AdminExpenses from './pages/admin/AdminExpenses';
import AdminNotifications from './pages/admin/AdminNotifications';
import AdminProfilePage from './pages/admin/AdminProfile';
import ResidentDetail from './pages/admin/ResidentDetail';
import RoomDetail from './pages/admin/RoomDetail';

import ResidentDashboard from './pages/resident/ResidentDashboard';
import ResidentPay from './pages/resident/ResidentPay';
import ResidentPayments from './pages/resident/ResidentPayments';
import ResidentDocuments from './pages/resident/ResidentDocuments';
import ResidentComplaints from './pages/resident/ResidentComplaints';
import ResidentNotifications from './pages/resident/ResidentNotifications';
import ResidentAttendance from './pages/resident/ResidentAttendance';
import ResidentProfilePage from './pages/resident/ResidentProfile';

import VendorDashboard from './pages/vendor/VendorDashboard';
import RegisterPG from './pages/auth/RegisterPG';
import Onboarding from './pages/Onboarding';
import Home from './pages/public/Home';
import About from './pages/public/About';
import Pricing from './pages/public/Pricing';
import Contact from './pages/public/Contact';
import Terms from './pages/public/Terms';
import Privacy from './pages/public/Privacy';
import RefundPolicy from './pages/public/RefundPolicy';
import { applyHostTechStatusBar } from './utils/statusBar';
import { GlobalBackButtonHandler } from './components/GlobalBackButtonHandler';

setupIonicReact();

const GlobalStatusBarSync: React.FC = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    void applyHostTechStatusBar();
  }, [pathname]);

  useEffect(() => {
    void applyHostTechStatusBar();

    const handleResume = () => {
      if (document.visibilityState !== 'hidden') {
        void applyHostTechStatusBar();
      }
    };

    document.addEventListener('visibilitychange', handleResume);
    window.addEventListener('focus', handleResume);
    window.addEventListener('pageshow', handleResume);

    return () => {
      document.removeEventListener('visibilitychange', handleResume);
      window.removeEventListener('focus', handleResume);
      window.removeEventListener('pageshow', handleResume);
    };
  }, []);

  return null;
};

const AdminTabs: React.FC = () => (
  <IonTabs>
    <IonRouterOutlet>
      <Route exact path="/admin/dashboard" component={AdminDashboard} />
      <Route exact path="/admin/payments" component={AdminPayments} />
      <Route exact path="/admin/residents" component={AdminResidents} />
      <Route exact path="/admin/residents/:id" component={ResidentDetail} />
      <Route exact path="/admin/rooms" component={AdminRooms} />
      <Route exact path="/admin/rooms/:id" component={RoomDetail} />
      <Route exact path="/admin/complaints" component={AdminComplaints} />
      <Route exact path="/admin/reports" component={AdminReports} />
      <Route exact path="/admin/attendance" component={AdminAttendance} />
      <Route exact path="/admin/expenses" component={AdminExpenses} />
      <Route exact path="/admin/notifications" component={AdminNotifications} />
      <Route exact path="/admin/profile" component={AdminProfilePage} />
    </IonRouterOutlet>
    <IonTabBar slot="bottom">
      <IonTabButton tab="dashboard" href="/admin/dashboard">
        <IonIcon icon={homeOutline} />
        <IonLabel>Home</IonLabel>
      </IonTabButton>
      <IonTabButton tab="payments" href="/admin/payments">
        <IonIcon icon={cardOutline} />
        <IonLabel>Verify</IonLabel>
      </IonTabButton>
      <IonTabButton tab="residents" href="/admin/residents">
        <IonIcon icon={peopleOutline} />
        <IonLabel>Residents</IonLabel>
      </IonTabButton>
      <IonTabButton tab="rooms" href="/admin/rooms">
        <IonIcon icon={businessOutline} />
        <IonLabel>Rooms</IonLabel>
      </IonTabButton>
      <IonTabButton tab="profile" href="/admin/profile">
        <IonIcon icon={personCircleOutline} />
        <IonLabel>Profile</IonLabel>
      </IonTabButton>
    </IonTabBar>
  </IonTabs>
);

const ResidentTabs: React.FC = () => (
  <IonTabs>
    <IonRouterOutlet>
      <Route exact path="/resident/dashboard" component={ResidentDashboard} />
      <Route exact path="/resident/pay" component={ResidentPay} />
      <Route exact path="/resident/history" component={ResidentPayments} />
      <Route exact path="/resident/payments" render={() => <Redirect to="/resident/history" />} />
      <Route exact path="/resident/documents" component={ResidentDocuments} />
      <Route exact path="/resident/complaints" component={ResidentComplaints} />
      <Route exact path="/resident/notifications" component={ResidentNotifications} />
      <Route exact path="/resident/attendance" component={ResidentAttendance} />
      <Route exact path="/resident/profile" component={ResidentProfilePage} />
    </IonRouterOutlet>
    <IonTabBar slot="bottom">
      <IonTabButton tab="home" href="/resident/dashboard">
        <IonIcon icon={homeOutline} />
        <IonLabel>Home</IonLabel>
      </IonTabButton>
      <IonTabButton tab="pay" href="/resident/pay">
        <IonIcon icon={cardOutline} />
        <IonLabel>Pay Rent</IonLabel>
      </IonTabButton>
      <IonTabButton tab="attendance" href="/resident/attendance">
        <IonIcon icon={moonOutline} />
        <IonLabel>Attendance</IonLabel>
      </IonTabButton>
      <IonTabButton tab="complaints" href="/resident/complaints">
        <IonIcon icon={chatbubbleEllipsesOutline} />
        <IonLabel>Issues</IonLabel>
      </IonTabButton>
      <IonTabButton tab="profile" href="/resident/profile">
        <IonIcon icon={personCircleOutline} />
        <IonLabel>Profile</IonLabel>
      </IonTabButton>
    </IonTabBar>
  </IonTabs>
);

const AppRoutes: React.FC = () => {
  const { user, loading } = useAuth();

  if (loading) return null;

  return (
    <IonReactRouter>
      <GlobalStatusBarSync />
      <GlobalBackButtonHandler />
      <IonRouterOutlet>
        <Route exact path="/" component={Home} />
        <Route exact path="/onboarding" component={Onboarding} />
        <Route exact path="/about" component={About} />
        <Route exact path="/pricing" component={Pricing} />
        <Route exact path="/contact" component={Contact} />
        <Route exact path="/terms" component={Terms} />
        <Route exact path="/privacy" component={Privacy} />
        <Route exact path="/refund-policy" component={RefundPolicy} />
        <Route exact path="/login" component={Login} />
        <Route exact path="/reset-password" component={ResetPassword} />
        <Route exact path="/register-pg" component={RegisterPG} />
        <Route
          path="/vendor"
          render={() => (user?.role === 'vendor' ? <VendorDashboard key={user.userId} /> : <Redirect to="/login" />)}
        />
        <Route
          path="/admin"
          render={() =>
            user?.role === 'admin' || user?.role === 'staff' ? (
              <AdminTabs key={user.userId} />
            ) : (
              <Redirect to="/login" />
            )
          }
        />
        <Route
          path="/resident"
          render={() => (user?.role === 'resident' ? <ResidentTabs key={user.userId} /> : <Redirect to="/login" />)}
        />
      </IonRouterOutlet>
    </IonReactRouter>
  );
};

const App: React.FC = () => (
  <IonApp>
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  </IonApp>
);

export default App;
