import React, { useCallback, useEffect } from 'react';
import { IonContent, IonPage, useIonViewWillEnter } from '@ionic/react';
import { useHistory } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { OnboardingContainer } from '../components/onboarding/OnboardingContainer';
import { markOnboardingCompleted } from '../utils/onboardingStorage';
import { applyHostTechStatusBar } from '../utils/statusBar';
import '../styles/onboarding.css';

const Onboarding: React.FC = () => {
  const { user } = useAuth();
  const history = useHistory();

  useEffect(() => {
    void applyHostTechStatusBar();
  }, []);

  useIonViewWillEnter(() => {
    void applyHostTechStatusBar();
  });

  const handleFinishOnboarding = useCallback(() => {
    markOnboardingCompleted();
    if (user?.role === 'vendor') {
      history.replace('/vendor');
    } else if (user?.role === 'admin' || user?.role === 'staff') {
      history.replace('/admin/dashboard');
    } else if (user?.role === 'resident') {
      history.replace('/resident/dashboard');
    } else {
      history.replace('/login');
    }
  }, [history, user]);

  return (
    <IonPage className="ht-ob-ion-page">
      <IonContent fullscreen scrollY={false} className="ht-ob-ion-content">
        <OnboardingContainer onComplete={handleFinishOnboarding} />
      </IonContent>
    </IonPage>
  );
};

export default Onboarding;
