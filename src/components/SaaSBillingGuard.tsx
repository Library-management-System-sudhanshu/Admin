import React, { useState, useEffect } from 'react';
import { useGetSaaSSubscriptionQuery, useStartSaaSTrialMutation, useGetSaaSPlansQuery, useCreateSaaSPaymentMutation, useVerifySaaSPaymentMutation } from '../store/api';
import { baseApi } from '../store/api/baseApi';
import { useSelector, useDispatch } from 'react-redux';
import type { RootState } from '../store';
import { setSubscriptionBlocked } from '../store/authSlice';
import { Button } from './ui/Button';
import { useToast } from './ui/ToastContext';
import { getErrorMessage } from '../utils/errorUtils';

interface SaaSBillingGuardProps {
  children: React.ReactNode;
}

export default function SaaSBillingGuard({ children }: SaaSBillingGuardProps) {
  const dispatch = useDispatch();
  const { user, subscriptionBlocked } = useSelector((state: RootState) => state.auth);
  const { showToast } = useToast();
  
  // Only apply guard if user is associated with a workspace (not SUPER_ADMIN on their own dashboard)
  // Super Admin managing all workspaces doesn't need a guard on the super admin dashboard.
  // But if Super Admin visits a tenant dashboard, they bypass it anyway? Let's just bypass for SUPER_ADMIN role.
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  
  const { 
    data: subscription, 
    isLoading: isSubLoading,
    error: subError
  } = useGetSaaSSubscriptionQuery(user?.workspaceId || '', {
    skip: !user?.workspaceId || isSuperAdmin,
  });

  const { data: plans = [] } = useGetSaaSPlansQuery({}, {
    skip: !user?.workspaceId || isSuperAdmin,
  });

  const [startTrial, { isLoading: isStartingTrial }] = useStartSaaSTrialMutation();
  const [createPayment, { isLoading: isCreatingPayment }] = useCreateSaaSPaymentMutation();
  const [verifyPayment, { isLoading: isVerifyingPayment }] = useVerifySaaSPaymentMutation();

  const [showWelcomeModal, setShowWelcomeModal] = useState(false);
  const [showExpiredModal, setShowExpiredModal] = useState(false);
  const [activePlanId, setActivePlanId] = useState<string | null>(null);
  
  // Helper to load Razorpay script
  const loadRazorpay = (): Promise<boolean> => {
    return new Promise((resolve) => {
      if ((window as any).Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  useEffect(() => {
    if (isSuperAdmin) return;

    if (subscriptionBlocked || subscription?.status === 'EXPIRED') {
      // Trial or Subscription expired (or API returned 403 SUBSCRIPTION_EXPIRED)
      setShowExpiredModal(true);
      setShowWelcomeModal(false);
      return;
    }

    if (isSubLoading) return;

    if (!subscription && !subError) {
      // No subscription found at all -> Brand new signup
      setShowWelcomeModal(true);
    } else {
      setShowWelcomeModal(false);
      setShowExpiredModal(false);
    }
  }, [subscription, isSubLoading, isSuperAdmin, subError, subscriptionBlocked]);

  const handleStartTrial = async () => {
    if (!user?.workspaceId) return;
    try {
      await startTrial({ workspaceId: user.workspaceId, days: 7 }).unwrap();
      dispatch(setSubscriptionBlocked(false));
      dispatch(baseApi.util.resetApiState());
      setShowWelcomeModal(false);
      showToast('Free trial started!', 'success');
    } catch (error) {
      console.error('Failed to start trial', error);
      showToast(getErrorMessage(error, 'Could not start free trial. Please contact support.'), 'error');
    }
  };

  const handlePayNow = async (plan: any) => {
    if (!user?.workspaceId || !plan?.id) {
      showToast('Please select a valid plan.', 'error');
      return;
    }

    setActivePlanId(plan.id);
    try {
      const res = await loadRazorpay();
      if (!res) {
        showToast('Razorpay SDK failed to load. Are you online?', 'error');
        setActivePlanId(null);
        return;
      }

      const orderData = await createPayment({
        workspaceId: user.workspaceId,
        saasPlanId: plan.id,
      }).unwrap();

      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID || 'rzp_test_T9hh97PsK4bGuG',
        amount: orderData.amount,
        currency: orderData.currency,
        name: 'StudyFlow',
        description: `SaaS Subscription: ${orderData.planName}`,
        order_id: orderData.orderId,
        modal: {
          ondismiss: () => setActivePlanId(null),
        },
        handler: async function (response: any) {
          try {
            await verifyPayment({
              workspaceId: user?.workspaceId || '',
              paymentData: {
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                saasPlanId: plan.id
              }
            }).unwrap();
            
            // On success, hide modals and reset API cache so all blocked/403 queries refetch immediately
            dispatch(setSubscriptionBlocked(false));
            dispatch(baseApi.util.resetApiState());
            setShowWelcomeModal(false);
            setShowExpiredModal(false);
            showToast('Subscription active!', 'success');
          } catch (err) {
            console.error('Verification failed', err);
            showToast('Payment verification failed. Please contact support.', 'error');
          } finally {
            setActivePlanId(null);
          }
        },
        prefill: {
          name: user.name,
          email: user.email,
        },
        theme: {
          color: '#0ea5e9'
        }
      };

      const paymentObject = new (window as any).Razorpay(options);
      paymentObject.open();
    } catch (err) {
      console.error('Error creating payment:', err);
      showToast(getErrorMessage(err, 'Failed to initiate payment. Please try again.'), 'error');
      setActivePlanId(null);
    }
  };

  if (isSuperAdmin) {
    return <>{children}</>;
  }

  // If there's no subscription OR it's expired, we MUST show a full screen takeover to prevent access.
  const isLocked = showWelcomeModal || showExpiredModal;

  return (
    <>
      {/* If locked, we blur the children to tease the dashboard but prevent interaction */}
      <div style={{ filter: isLocked ? 'blur(8px)' : 'none', pointerEvents: isLocked ? 'none' : 'auto', height: '100%' }}>
        {children}
      </div>

      {showWelcomeModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            background: 'rgba(15, 23, 42, 0.72)',
            backdropFilter: 'blur(6px)',
          }}
        >
          <div
            style={{
              background: '#ffffff',
              padding: 'clamp(1.5rem, 4vw, 2.5rem) clamp(1.25rem, 4vw, 2rem)',
              borderRadius: '20px',
              maxWidth: '460px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              textAlign: 'center',
              border: '1px solid #e2e8f0',
              boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.35)',
            }}
          >
            <div
              style={{
                width: '56px',
                height: '56px',
                margin: '0 auto 1.25rem',
                borderRadius: '16px',
                background: 'linear-gradient(135deg, #e0f2fe 0%, #bae6fd 100%)',
                color: '#0284c7',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.5rem',
                fontWeight: 700,
              }}
            >
              ✦
            </div>
            <h2 style={{ fontSize: '1.625rem', fontWeight: 800, margin: '0 0 0.75rem', color: '#0f172a', letterSpacing: '-0.02em' }}>
              Welcome to StudyFlow
            </h2>
            <p style={{ color: '#475569', margin: '0 0 1.75rem', fontSize: '0.975rem', lineHeight: 1.6 }}>
              Start managing your library, seats, and students effortlessly with a 7-day free trial — no credit card required.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', width: '100%' }}>
              <Button
                variant="primary"
                fullWidth
                onClick={handleStartTrial}
                disabled={isStartingTrial || isCreatingPayment}
                style={{ padding: '0.875rem 1.25rem', fontSize: '1rem', fontWeight: 600, borderRadius: '12px' }}
              >
                {isStartingTrial ? 'Starting Trial...' : 'Start 7-Day Free Trial'}
              </Button>
              {plans.length > 0 && (
                <Button
                  variant="outline"
                  fullWidth
                  disabled={isStartingTrial || isCreatingPayment}
                  onClick={() => handlePayNow(plans[0])}
                  style={{
                    padding: '0.875rem 1.25rem',
                    fontSize: '0.95rem',
                    fontWeight: 600,
                    borderRadius: '12px',
                    color: '#0284c7',
                    borderColor: '#bae6fd',
                    background: '#f0f9ff',
                  }}
                >
                  {isCreatingPayment ? 'Loading...' : 'Pay & Get 7 Days Free (Cancel Anytime)'}
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {showExpiredModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            background: 'rgba(15, 23, 42, 0.78)',
            backdropFilter: 'blur(8px)',
          }}
        >
          <div
            style={{
              background: '#ffffff',
              padding: 'clamp(1.5rem, 4vw, 2.25rem) clamp(1.25rem, 4vw, 2rem)',
              borderRadius: '20px',
              maxWidth: plans.length <= 1 ? '460px' : plans.length === 2 ? '680px' : '960px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              textAlign: 'center',
              border: '1px solid #e2e8f0',
              boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.4)',
            }}
          >
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.375rem 0.875rem',
                borderRadius: '9999px',
                background: '#fef2f2',
                color: '#dc2626',
                fontSize: '0.8rem',
                fontWeight: 700,
                letterSpacing: '0.03em',
                textTransform: 'uppercase',
                marginBottom: '1rem',
                border: '1px solid #fecaca',
              }}
            >
              Subscription Expired
            </div>

            <h2 style={{ fontSize: '1.75rem', fontWeight: 800, margin: '0 0 0.625rem', color: '#0f172a', letterSpacing: '-0.02em' }}>
              Renew Your Plan to Continue
            </h2>
            <p style={{ color: '#64748b', margin: '0 auto 1.75rem', fontSize: '0.975rem', maxWidth: '540px', lineHeight: 1.6 }}>
              Your library access is temporarily paused. Choose a plan below to immediately restore full access to your dashboard, students, and reports.
            </p>

            {plans.length > 0 && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                  gap: '1.25rem',
                  alignItems: 'stretch',
                  paddingTop: '0.875rem',
                  textAlign: 'left',
                }}
              >
                {plans.map((plan: any, index: number) => {
                  const isFeatured = plans.length > 1 && index === 1;
                  const isProcessingThisPlan = activePlanId === plan.id && (isCreatingPayment || isVerifyingPayment);
                  return (
                    <div
                      key={plan.id}
                      style={{
                        position: 'relative',
                        height: '100%',
                        background: isFeatured ? 'linear-gradient(180deg, #f0f9ff 0%, #ffffff 100%)' : '#ffffff',
                        border: isFeatured ? '2px solid #0ea5e9' : '1px solid #e2e8f0',
                        borderRadius: '16px',
                        padding: '1.5rem',
                        display: 'flex',
                        flexDirection: 'column',
                        boxShadow: isFeatured
                          ? '0 10px 25px -5px rgba(14, 165, 233, 0.15)'
                          : '0 1px 3px rgba(15, 23, 42, 0.05)',
                      }}
                    >
                      {isFeatured && (
                        <span
                          style={{
                            position: 'absolute',
                            top: '-11px',
                            right: '16px',
                            background: '#0ea5e9',
                            color: '#ffffff',
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            padding: '0.2rem 0.6rem',
                            borderRadius: '9999px',
                            textTransform: 'uppercase',
                            letterSpacing: '0.04em',
                          }}
                        >
                          Popular
                        </span>
                      )}
                      <h3 style={{ fontSize: '1.125rem', fontWeight: 700, margin: '0 0 0.5rem', color: '#0f172a' }}>
                        {plan.name}
                      </h3>
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.25rem', marginBottom: '1.25rem' }}>
                        <span style={{ fontSize: '2rem', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em' }}>
                          ₹{plan.price}
                        </span>
                        <span style={{ fontSize: '0.875rem', color: '#64748b', fontWeight: 500 }}>/month</span>
                      </div>
                      <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 1.5rem', flexGrow: 1, display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
                        {plan.features?.map((f: string, idx: number) => (
                          <li key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', fontSize: '0.875rem', color: '#475569', lineHeight: 1.4 }}>
                            <span style={{ color: '#10b981', fontWeight: 700, flexShrink: 0 }}>✓</span>
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                      <Button
                        variant="primary"
                        fullWidth
                        disabled={activePlanId !== null || isCreatingPayment || isVerifyingPayment}
                        onClick={() => handlePayNow(plan)}
                        style={{ marginTop: 'auto', borderRadius: '10px', padding: '0.75rem 1rem', fontWeight: 600 }}
                      >
                        {isProcessingThisPlan ? 'Processing...' : 'Choose Plan'}
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}

            {plans.length === 0 && (
              <div
                style={{
                  padding: '2rem',
                  background: '#f8fafc',
                  borderRadius: '12px',
                  border: '1px dashed #cbd5e1',
                  color: '#475569',
                  fontSize: '0.95rem',
                }}
              >
                No plans available at the moment. Please contact support.
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
