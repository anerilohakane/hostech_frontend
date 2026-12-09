import React from 'react';
import { Redirect } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { hasSeenOnboarding } from '../../utils/onboardingStorage';
import Onboarding from '../Onboarding';

const Home: React.FC = () => {
  const { user } = useAuth();

  if (user?.role === 'vendor') {
    return <Redirect to="/vendor" />;
  }
  if (user?.role === 'admin' || user?.role === 'staff') {
    return <Redirect to="/admin/dashboard" />;
  }
  if (user?.role === 'resident') {
    return <Redirect to="/resident/dashboard" />;
  }

  if (hasSeenOnboarding()) {
    return <Redirect to="/login" />;
  }

  return <Onboarding />;
};

export default Home;
