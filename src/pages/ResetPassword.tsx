import React, { useEffect, useState } from 'react';
import {
  IonButton,
  IonContent,
  IonIcon,
  IonInput,
  IonPage,
  IonSpinner,
} from '@ionic/react';
import {
  checkmarkCircleOutline,
  eyeOffOutline,
  eyeOutline,
  lockClosedOutline,
  mailOutline,
} from 'ionicons/icons';
import { useHistory, useLocation } from 'react-router-dom';
import { authService } from '../services';
import { applyHostTechStatusBar } from '../utils/statusBar';
import { isValidEmail } from '../utils/validation';

const ResetPassword: React.FC = () => {
  const location = useLocation();
  const history = useHistory();
  const initialEmail = new URLSearchParams(location.search).get('email') || '';

  const [emailInput, setEmailInput] = useState<string | null>(null);
  const email = emailInput !== null ? emailInput : initialEmail;
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void applyHostTechStatusBar();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    const cleanEmail = email.trim().toLowerCase();
    const cleanPass = newPassword.trim();
    const cleanConfirm = confirmPassword.trim();

    if (!cleanEmail || !cleanPass || !cleanConfirm) {
      setError('Please fill in all fields.');
      return;
    }
    if (!isValidEmail(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (cleanPass.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (cleanPass !== cleanConfirm) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res: any = await authService.resetPassword(cleanEmail, cleanPass);
      setSuccessMessage(
        res?.message ||
          'Password updated successfully! You can now log in to HostTech with your new password.'
      );
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setError(err?.response?.data?.error || err?.message || 'Failed to update password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <IonPage>
      <IonContent fullscreen className="ion-padding">
        <div
          style={{
            minHeight: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'linear-gradient(135deg, #326D75 0%, #25565D 100%)',
            padding: '24px 16px',
            borderRadius: '0px',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '440px',
              background: '#ffffff',
              borderRadius: '20px',
              padding: '32px 26px',
              boxShadow: '0 14px 32px rgba(15, 23, 42, 0.18)',
            }}
          >
            <div style={{ textAlign: 'center', marginBottom: '24px' }}>
              <h1 style={{ margin: 0, fontSize: '26px', fontWeight: 800, color: '#326D75' }}>
                Host<span style={{ color: '#e99a35' }}>Tech</span>
              </h1>
              <p style={{ margin: '6px 0 0', fontSize: '13px', color: '#64748b', fontWeight: 600 }}>
                Set Your New Password
              </p>
            </div>

            {successMessage ? (
              <div
                style={{
                  background: '#f0fdf4',
                  border: '1.5px solid #86efac',
                  borderRadius: '14px',
                  padding: '20px 16px',
                  textAlign: 'center',
                  color: '#166534',
                }}
              >
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontWeight: 800,
                    fontSize: '16px',
                    marginBottom: '8px',
                  }}
                >
                  <IonIcon icon={checkmarkCircleOutline} style={{ fontSize: '22px' }} />
                  <span>Success!</span>
                </div>
                <p style={{ margin: 0, fontSize: '13px', lineHeight: 1.5 }}>{successMessage}</p>
                <p style={{ marginTop: '12px', marginBottom: '18px', fontSize: '12px', color: '#15803d' }}>
                  Open your HostTech mobile or web app and log in with your updated password.
                </p>
                <IonButton
                  expand="block"
                  onClick={() => history.replace('/login')}
                  style={{
                    '--background': '#326D75',
                    '--color': '#ffffff',
                    '--border-radius': '12px',
                    fontWeight: 800,
                    height: '44px',
                  }}
                >
                  Go to Login
                </IonButton>
              </div>
            ) : (
              <form onSubmit={handleSubmit}>
                {error && (
                  <div
                    style={{
                      background: '#fef2f2',
                      border: '1px solid #fca5a5',
                      borderRadius: '10px',
                      padding: '10px 14px',
                      marginBottom: '16px',
                      color: '#b91c1c',
                      fontSize: '13px',
                      fontWeight: 600,
                    }}
                  >
                    {error}
                  </div>
                )}

                <div style={{ marginBottom: '14px' }}>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '12px',
                      fontWeight: 700,
                      color: '#475569',
                      marginBottom: '6px',
                    }}
                  >
                    Email Address
                  </label>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      border: '1.5px solid #e2e8f0',
                      borderRadius: '12px',
                      padding: '0 12px',
                      background: '#f8fafc',
                    }}
                  >
                    <IonIcon icon={mailOutline} style={{ color: '#64748b', fontSize: '18px' }} />
                    <IonInput
                      type="email"
                      required
                      placeholder="you@example.com"
                      value={email}
                      onIonInput={(e) => setEmailInput(String(e.detail.value ?? ''))}
                      onIonChange={(e) => setEmailInput(String(e.detail.value ?? ''))}
                    />
                  </div>
                </div>

                <div style={{ marginBottom: '14px' }}>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '12px',
                      fontWeight: 700,
                      color: '#475569',
                      marginBottom: '6px',
                    }}
                  >
                    New Password
                  </label>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      border: '1.5px solid #e2e8f0',
                      borderRadius: '12px',
                      padding: '0 12px',
                      background: '#f8fafc',
                    }}
                  >
                    <IonIcon icon={lockClosedOutline} style={{ color: '#64748b', fontSize: '18px' }} />
                    <IonInput
                      type={showNewPassword ? 'text' : 'password'}
                      required
                      placeholder="At least 6 characters"
                      value={newPassword}
                      onIonInput={(e) => setNewPassword(String(e.detail.value ?? ''))}
                      onIonChange={(e) => setNewPassword(String(e.detail.value ?? ''))}
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((v) => !v)}
                      aria-label="Toggle password visibility"
                      style={{ background: 'transparent', border: 'none', color: '#64748b', padding: 4 }}
                    >
                      <IonIcon icon={showNewPassword ? eyeOffOutline : eyeOutline} style={{ fontSize: '18px' }} />
                    </button>
                  </div>
                </div>

                <div style={{ marginBottom: '20px' }}>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '12px',
                      fontWeight: 700,
                      color: '#475569',
                      marginBottom: '6px',
                    }}
                  >
                    Confirm New Password
                  </label>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      border: '1.5px solid #e2e8f0',
                      borderRadius: '12px',
                      padding: '0 12px',
                      background: '#f8fafc',
                    }}
                  >
                    <IonIcon icon={lockClosedOutline} style={{ color: '#64748b', fontSize: '18px' }} />
                    <IonInput
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      placeholder="Re-enter new password"
                      value={confirmPassword}
                      onIonInput={(e) => setConfirmPassword(String(e.detail.value ?? ''))}
                      onIonChange={(e) => setConfirmPassword(String(e.detail.value ?? ''))}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((v) => !v)}
                      aria-label="Toggle confirm password visibility"
                      style={{ background: 'transparent', border: 'none', color: '#64748b', padding: 4 }}
                    >
                      <IonIcon icon={showConfirmPassword ? eyeOffOutline : eyeOutline} style={{ fontSize: '18px' }} />
                    </button>
                  </div>
                </div>

                <IonButton
                  expand="block"
                  type="submit"
                  disabled={loading}
                  style={{
                    '--background': '#326D75',
                    '--color': '#ffffff',
                    '--border-radius': '12px',
                    fontWeight: 800,
                    height: '46px',
                  }}
                >
                  {loading ? <IonSpinner name="crescent" /> : 'Save New Password'}
                </IonButton>

                <div style={{ textAlign: 'center', marginTop: '14px' }}>
                  <button
                    type="button"
                    onClick={() => history.replace('/login')}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#326D75',
                      fontSize: '13px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Back to Login
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default ResetPassword;
