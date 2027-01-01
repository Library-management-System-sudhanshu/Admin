import React, { useState } from 'react';
import { useSelector } from 'react-redux';
import { Box, Typography, Card, TextField, Tabs, Tab } from '@mui/material';
import { Button } from '../components/ui/Button';
import type { RootState } from '../store';
import {
  useGetSettingsQuery,
  useUpdateSettingsMutation,
  useGetBranchesQuery,
  useTriggerSafetyAlarmMutation,
  useGetSaaSSubscriptionQuery,
  useGetSaaSPlansQuery,
  useCreateSaaSPaymentMutation,
  useVerifySaaSPaymentMutation
} from '../store/api';
import { useToast } from '../components/ui/ToastContext';
import { Select } from '../components/ui/Select';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { AlertTriangle, ShieldAlert, Radio, Volume2, Check, CreditCard } from 'lucide-react';
import WhatsAppConnectionSettings from '../components/settings/WhatsAppConnectionSettings';

export default function Settings() {
  const { user } = useSelector((state: RootState) => state.auth);
  const { data: settings } = useGetSettingsQuery(user?.workspaceId, { skip: !user?.workspaceId });
  const [updateSettings, { isLoading: isSavingSettings }] = useUpdateSettingsMutation();
  const { data: branches } = useGetBranchesQuery(user?.workspaceId, { skip: !user?.workspaceId });
  const [triggerSafetyAlarm, { isLoading: isTriggeringAlarm }] = useTriggerSafetyAlarmMutation();
  const { showToast } = useToast();

  const { data: saasSubscription } = useGetSaaSSubscriptionQuery(user?.workspaceId, { skip: !user?.workspaceId });
  const { data: saasPlans = [] } = useGetSaaSPlansQuery({});
  const [createSaaSPayment, { isLoading: isCreatingSaaSPayment }] = useCreateSaaSPaymentMutation();
  const [verifySaaSPayment, { isLoading: isVerifyingSaaSPayment }] = useVerifySaaSPaymentMutation();

  const [upiId, setUpiId] = useState('');
  const [qrCodeUrl, setQrCodeUrl] = useState('');

  // Tabs state
  const [activeTab, setActiveTab] = useState(0);
  const [hoveredPlanId, setHoveredPlanId] = useState<string | null>(null);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('tab') === 'subscription') {
      setActiveTab(2);
    } else if (params.get('tab') === 'whatsapp') {
      setActiveTab(3);
    }
  }, []);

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

  const handlePayNow = async (plan: any) => {
    if (!user?.workspaceId || !plan) {
      showToast("Please select a valid plan.", 'error');
      return;
    }

    const sdkLoaded = await loadRazorpay();
    if (!sdkLoaded) {
      showToast('Razorpay SDK failed to load. Are you online?', 'error');
      return;
    }

    try {
      const orderData = await createSaaSPayment({
        workspaceId: user.workspaceId,
        saasPlanId: plan.id,
        isAnnual: billingCycle === 'annual',
        billingCycle: billingCycle === 'annual' ? 'ANNUAL' : 'MONTHLY',
      }).unwrap();

      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: orderData.amount,
        currency: orderData.currency,
        name: 'StudyFlow',
        description: `SaaS Subscription: ${orderData.planName}`,
        order_id: orderData.orderId,
        handler: async function (response: any) {
          try {
            await verifySaaSPayment({
              workspaceId: user?.workspaceId || '',
              paymentData: {
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                saasPlanId: plan.id
              }
            }).unwrap();
            showToast('Subscription activated successfully!', 'success');

          } catch (err) {
            console.error('Verification failed', err);
            showToast('Payment verification failed. Please contact support.', 'error');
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
      showToast('Failed to initiate payment. Please try again.', 'error');
    }
  };

  // SOS parameters state
  const [alarmType, setAlarmType] = useState('FIRE');
  const [exitGate, setExitGate] = useState('Gate No 2');
  const [targetBranchId, setTargetBranchId] = useState('');
  const [customMsg, setCustomMsg] = useState('');
  const [isSosConfirmOpen, setIsSosConfirmOpen] = useState(false);

  // Sync state once settings are loaded
  React.useEffect(() => {
    if (settings) {
      setUpiId(settings.upiId || '');
      setQrCodeUrl(settings.qrCodeUrl || '');
    }
  }, [settings]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.workspaceId) return;
    try {
      await updateSettings({
        workspaceId: user.workspaceId,
        data: { upiId, qrCodeUrl },
      }).unwrap();
      showToast('Payment settings updated successfully!', 'success');
    } catch (err) {
      showToast('Failed to save payment settings', 'error');
    }
  };

  const playBuzzerSound = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(440, ctx.currentTime);

      // Siren modulation
      for (let i = 0; i < 10; i++) {
        osc.frequency.linearRampToValueAtTime(880, ctx.currentTime + i * 0.5 + 0.25);
        osc.frequency.linearRampToValueAtTime(440, ctx.currentTime + i * 0.5 + 0.5);
      }

      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 5.0);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 5.0);
    } catch (e) {
      console.warn('Failed to play buzzer audio:', e);
    }
  };

  const handleTriggerAlarm = async () => {
    try {
      await triggerSafetyAlarm({
        type: alarmType,
        gate: exitGate,
        message: customMsg.trim() || undefined,
        branchId: targetBranchId || undefined,
      }).unwrap();

      showToast('Emergency safety alarm broadcasted successfully!', 'success');
      playBuzzerSound();
      setIsSosConfirmOpen(false);
      setCustomMsg('');
    } catch (err: any) {
      showToast(err?.data?.message || 'Failed to trigger safety alarm', 'error');
    }
  };

  return (
    <Box>
      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.4; transform: scale(0.9); }
        }
        @keyframes pulsate {
          0% { transform: scale(0.9); opacity: 0.8; }
          50% { transform: scale(1.1); opacity: 0.4; }
          100% { transform: scale(1.3); opacity: 0; }
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes bounce-slow {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-4px); }
        }
      `}</style>



      {/* Tabs Layout */}
      <Box sx={{ borderBottom: 1, borderColor: '#E2E8F0', mb: 4 }}>
        <Tabs
          value={activeTab}
          onChange={(_, newValue) => setActiveTab(newValue)}
          aria-label="settings tabs"
          sx={{
            '& .MuiTab-root': {
              fontWeight: 600,
              textTransform: 'none',
              fontSize: '0.95rem',
              color: '#64748B',
              pb: 1.5,
              minWidth: 120,
              '&:hover': {
                color: '#0F172A',
              }
            },
            '& .Mui-selected': {
              color: '#2563EB !important',
            },
            '& .MuiTabs-indicator': {
              backgroundColor: '#2563EB',
              height: '3px',
              borderRadius: '3px 3px 0 0',
            }
          }}
        >
          <Tab label="Payment Settings" />
          <Tab label="Emergency SOS Broadcast" />
          <Tab label="SaaS Subscription" />
          <Tab label="WhatsApp Connection" />
        </Tabs>
      </Box>

      {/* Payment Configuration Settings Tab */}
      {activeTab === 0 && (
        <Card sx={{ p: 3, border: '1px solid #E2E8F0', boxShadow: 'none' }}>
          <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
            Payment & UPI Configuration
          </Typography>
          <form onSubmit={handleSaveSettings}>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              <TextField
                label="UPI ID (for student plan renewals)"
                fullWidth
                placeholder="e.g. 8840839079@upi"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
              />
              <TextField
                label="Custom QR Code Image URL (optional)"
                fullWidth
                placeholder="e.g. https://example.com/qr-code.png"
                value={qrCodeUrl}
                onChange={(e) => setQrCodeUrl(e.target.value)}
                helperText="If blank, the system automatically generates a dynamic scan-and-pay QR code based on your UPI ID."
              />
              {upiId && (
                <Box sx={{ mt: 1, p: 2, bgcolor: '#F8FAFC', borderRadius: 2, display: 'inline-flex', flexDirection: 'column', alignItems: 'center', alignSelf: 'flex-start', border: '1px dashed #E2E8F0' }}>
                  <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary', mb: 1 }}>
                    Preview UPI QR Code
                  </Typography>
                  <img
                    src={qrCodeUrl || `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(`upi://pay?pa=${upiId}&pn=StudyFlow&am=1500&cu=INR`)}`}
                    alt="UPI QR Code Preview"
                    style={{ width: 150, height: 150, borderRadius: 8, objectFit: 'contain' }}
                  />
                </Box>
              )}
              <Button
                type="submit"
                variant="primary"
                isLoading={isSavingSettings}
                style={{ alignSelf: 'flex-start', borderRadius: '10px', backgroundColor: 'var(--accent-blue)', borderColor: 'var(--accent-blue)' }}
              >
                Save Payment Settings
              </Button>
            </Box>
          </form>
        </Card>
      )}

      {/* Emergency SOS Settings Tab */}
      {activeTab === 1 && (
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1.2fr 0.8fr' }, gap: 3 }}>
          {/* Form Configuration Card */}
          <Card sx={{ p: 3, border: '1px solid #E2E8F0', boxShadow: 'none', display: 'flex', flexDirection: 'column', gap: 3 }}>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700, color: '#0F172A', display: 'flex', alignItems: 'center', gap: 1 }}>
                <ShieldAlert style={{ color: '#DC2626' }} /> Emergency Broadcast Configuration
              </Typography>
              <Typography variant="body2" sx={{ color: '#64748B', mt: 1 }}>
                Configure real-time safety announcements, exit routes, and evacuation scopes during an emergency drill or live situation.
              </Typography>
            </Box>

            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#1E293B' }}>Target Scope (Branch)</label>
                <Select
                  value={targetBranchId}
                  onChange={(val) => setTargetBranchId(val)}
                  placeholder="All Branches (Workspace-wide)"
                  options={[
                    { value: '', label: 'All Branches (Workspace-wide)' },
                    ...(branches?.map((b: any) => ({ value: b.id, label: b.name })) || [])
                  ]}
                />
              </div>

              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#1E293B' }}>Alarm Type</label>
                  <Select
                    value={alarmType}
                    onChange={(val) => setAlarmType(val)}
                    options={[
                      { value: 'FIRE', label: '🔥 Fire Alarm' },
                      { value: 'EARTHQUAKE', label: '🌋 Earthquake Alarm' },
                      { value: 'MEDICAL', label: '🚨 Medical Emergency' },
                      { value: 'SECURITY', label: '🔒 Security / Lockdown' },
                      { value: 'TEST', label: '🛠️ Drill / Test Alarm' },
                    ]}
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#1E293B' }}>Evacuation Route / Exit Gate</label>
                  <Select
                    value={exitGate}
                    onChange={(val) => setExitGate(val)}
                    options={[
                      { value: 'Gate No 1', label: 'Gate No 1 (Main Road)' },
                      { value: 'Gate No 2', label: 'Gate No 2 (Parking Area)' },
                      { value: 'Emergency Fire Exit', label: 'Emergency Fire Exit' },
                      { value: 'Main Entrance', label: 'Main Entrance' },
                      { value: 'Assembly Area', label: 'Assembly Area (Outside)' },
                    ]}
                  />
                </div>
              </Box>

              <Input
                label="Custom Instructions / Message (Optional)"
                placeholder="e.g. Leave all bags behind and assemble at exit gate. Remain calm."
                value={customMsg}
                onChange={(e) => setCustomMsg(e.target.value)}
              />
            </Box>
          </Card>

          {/* Trigger Action Panel Card */}
          <Card
            sx={{
              p: 3,
              border: '1px solid #FECDD3',
              boxShadow: 'none',
              background: 'linear-gradient(180deg, #FFF5F5 0%, #FFF1F2 100%)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              position: 'relative',
              overflow: 'hidden',
              minHeight: 320
            }}
          >
            <Box sx={{ zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2.5 }}>
              {/* Status Indicator */}
              <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1, bgcolor: '#FEE2E2', px: 2, py: 0.5, borderRadius: 100, border: '1px solid #FCA5A5' }}>
                <Box
                  sx={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    bgcolor: '#DC2626',
                    animation: 'pulse 1.5s infinite'
                  }}
                />
                <Typography variant="caption" sx={{ fontWeight: 700, color: '#991B1B', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                  System Ready
                </Typography>
              </Box>

              <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#991B1B', textTransform: 'uppercase', mt: 1 }}>
                SOS Panic Command
              </Typography>

              {/* Pulsating SOS Trigger Button */}
              <Box
                onClick={() => setIsSosConfirmOpen(true)}
                sx={{
                  width: 140,
                  height: 140,
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #EF4444 0%, #B91C1C 100%)',
                  boxShadow: '0 0 0 0 rgba(220, 38, 38, 0.4), 0 10px 25px -5px rgba(220, 38, 38, 0.5)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  userSelect: 'none',
                  transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                  position: 'relative',
                  border: '6px solid #FFF1F2',
                  '&:hover': {
                    transform: 'scale(1.05)',
                    boxShadow: '0 0 25px 10px rgba(220, 38, 38, 0.5), 0 10px 25px -5px rgba(220, 38, 38, 0.6)',
                  },
                  '&:active': {
                    transform: 'scale(0.95)',
                  }
                }}
              >
                {/* Pulsating Ring Effect */}
                <Box
                  sx={{
                    position: 'absolute',
                    top: -12,
                    left: -12,
                    right: -12,
                    bottom: -12,
                    borderRadius: '50%',
                    border: '2px solid #EF4444',
                    opacity: 0.4,
                    animation: 'pulsate 2s infinite ease-out',
                    pointerEvents: 'none'
                  }}
                />
                <Radio size={36} style={{ color: '#ffffff', marginBottom: '4px', animation: 'bounce-slow 3s infinite' }} />
                <Typography variant="button" sx={{ fontWeight: 900, color: '#ffffff', letterSpacing: '0.1em', fontSize: '1rem' }}>
                  PUSH SOS
                </Typography>
              </Box>

              <Typography variant="body2" sx={{ color: '#7F1D1D', fontWeight: 500, maxWidth: '240px', lineHeight: 1.4, fontSize: '0.8rem', mt: 1 }}>
                Pushes real-time warnings, alarm sounds, and instructions to all students instantly.
              </Typography>

              {/* Siren simulator demo */}
              <Button
                variant="outline"
                onClick={playBuzzerSound}
                style={{
                  borderColor: '#FCA5A5',
                  color: '#991B1B',
                  backgroundColor: '#ffffff',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  borderRadius: '8px',
                  padding: '6px 12px',
                  marginTop: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <Volume2 size={14} /> Test Siren Audio
              </Button>
            </Box>
          </Card>
        </Box>
      )}

      {/* SaaS Subscription Settings Tab */}
      {activeTab === 2 && (
        <Box>
          {/* Current Subscription Status */}
          <Card sx={{ p: 3, border: '1px solid #E2E8F0', boxShadow: 'none', mb: 4 }}>
            <Typography variant="h6" sx={{ fontWeight: 600, mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
              <CreditCard size={20} style={{ color: '#2563EB' }} />
              Current Subscription Status
            </Typography>

            {saasSubscription ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '2rem', fontSize: '0.9rem' }}>
                <div>
                  <div style={{ color: '#64748B', fontSize: '0.8rem', fontWeight: 600 }}>PLAN LEVEL</div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0F172A', marginTop: '4px', textTransform: 'uppercase' }}>
                    {saasSubscription.saasPlan?.name || 'Trial Plan'}
                  </div>
                </div>
                <div>
                  <div style={{ color: '#64748B', fontSize: '0.8rem', fontWeight: 600 }}>STATUS</div>
                  <div style={{ marginTop: '4px' }}>
                    <span style={{
                      background: saasSubscription.status === 'ACTIVE' ? '#DCFCE7' : '#FEF3C7',
                      color: saasSubscription.status === 'ACTIVE' ? '#166534' : '#b45309',
                      padding: '4px 10px',
                      borderRadius: '6px',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      textTransform: 'uppercase'
                    }}>
                      {saasSubscription.status}
                    </span>
                  </div>
                </div>
                <div>
                  <div style={{ color: '#64748B', fontSize: '0.8rem', fontWeight: 600 }}>
                    {saasSubscription.status === 'TRIAL' ? 'TRIAL END DATE' : 'NEXT RENEWAL DATE'}
                  </div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0F172A', marginTop: '4px' }}>
                    {new Date(saasSubscription.status === 'TRIAL' ? saasSubscription.trialEndDate : saasSubscription.currentPeriodEnd).toLocaleDateString(undefined, { dateStyle: 'long' })}
                  </div>
                </div>
              </div>
            ) : (
              <p style={{ color: '#64748B', margin: 0 }}>No active subscription or trial found. Please start a trial or contact support.</p>
            )}
          </Card>

          {/* Pricing Plans & Upgrades Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px', marginBottom: '1.75rem' }}>
            <div>
              <Typography variant="h6" sx={{ fontWeight: 700, m: 0 }}>
                Upgrade / Purchase Subscription
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
                Select a plan tailored to your physical seats, rooms, and multi-branch scale.
              </Typography>
            </div>

            {/* Monthly / Annual toggle switch */}
            <div style={{
              display: 'inline-flex',
              background: '#e2e8f0',
              borderRadius: '12px',
              padding: '4px',
              border: '1px solid #cbd5e1'
            }}>
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                style={{
                  border: 'none',
                  background: billingCycle === 'monthly' ? '#ffffff' : 'transparent',
                  color: billingCycle === 'monthly' ? '#0f172a' : '#64748b',
                  padding: '6px 14px',
                  borderRadius: '8px',
                  fontWeight: 700,
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                  boxShadow: billingCycle === 'monthly' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                  transition: 'all 0.2s'
                }}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('annual')}
                style={{
                  border: 'none',
                  background: billingCycle === 'annual' ? '#ffffff' : 'transparent',
                  color: billingCycle === 'annual' ? '#0f172a' : '#64748b',
                  padding: '6px 14px',
                  borderRadius: '8px',
                  fontWeight: 700,
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  boxShadow: billingCycle === 'annual' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                  transition: 'all 0.2s'
                }}
              >
                Annual (2 Mo Free)
                <span style={{ background: '#dcfce7', color: '#166534', fontSize: '0.68rem', padding: '1px 5px', borderRadius: '4px', fontWeight: 800 }}>
                  Save 17%
                </span>
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
            {saasPlans.map((plan: any) => {
              const isCurrent = saasSubscription && saasSubscription.saasPlanId === plan.id && saasSubscription.status === 'ACTIVE';
              const isHovered = hoveredPlanId === plan.id;
              
              // Color Tokens:
              // C6FE62 (active card btn)
              // 232323 (active card background)
              // F2F2F2 (unactive card colour)
              // E3E3E3 (inactive card btn)
              const cardBg = isCurrent ? '#232323' : '#F2F2F2';
              const cardBorder = isCurrent ? '2px solid #C6FE62' : '1.5px solid #E3E3E3';
              const cardShadow = isCurrent 
                ? '0 20px 25px -5px rgba(198, 254, 98, 0.15), 0 10px 10px -5px rgba(198, 254, 98, 0.1)' 
                : (isHovered ? '0 10px 15px -3px rgba(0,0,0,0.05)' : '0 1px 3px rgba(0,0,0,0.02)');
              const titleColor = isCurrent ? '#FFFFFF' : '#232323';
              const descColor = isCurrent ? '#A3A3A3' : '#525252';
              const priceColor = isCurrent ? '#C6FE62' : '#232323';
              const periodColor = isCurrent ? '#888888' : '#737373';
              const featureColor = isCurrent ? '#E5E5E5' : '#404040';

              return (
                <div 
                  key={plan.id}
                  onMouseEnter={() => setHoveredPlanId(plan.id)}
                  onMouseLeave={() => setHoveredPlanId(null)}
                  style={{ 
                    border: cardBorder, 
                    borderRadius: '20px', 
                    padding: '2rem', 
                    background: cardBg,
                    boxShadow: cardShadow,
                    position: 'relative',
                    display: 'flex',
                    flexDirection: 'column',
                    transform: isHovered ? 'translateY(-4px)' : 'translateY(0)',
                    transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                    minHeight: '420px'
                  }}
                >
                  {isCurrent && (
                    <span style={{
                      position: 'absolute',
                      top: '-12px',
                      right: '24px',
                      background: '#C6FE62',
                      color: '#000000',
                      padding: '4px 14px',
                      borderRadius: '9999px',
                      fontSize: '0.7rem',
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                      border: '1.5px solid #232323'
                    }}>
                      Current Plan
                    </span>
                  )}
                  <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.25rem', color: titleColor, fontWeight: 800 }}>{plan.name}</h3>
                  <p style={{ margin: '0 0 1.5rem 0', color: descColor, fontSize: '0.85rem', lineHeight: 1.4, minHeight: '38px' }}>{plan.description}</p>
                  
                  <div style={{ display: 'flex', alignItems: 'baseline', marginBottom: '1rem', borderBottom: `1px solid ${isCurrent ? '#333333' : '#e5e7eb'}`, paddingBottom: '14px' }}>
                    <span style={{ fontSize: '2.25rem', fontWeight: 900, color: priceColor }}>
                      ₹{billingCycle === 'annual' ? (plan.annualPrice ? Number(plan.annualPrice).toLocaleString('en-IN') : (Number(plan.price) * 10).toLocaleString('en-IN')) : Number(plan.price).toLocaleString('en-IN')}
                    </span>
                    <span style={{ color: periodColor, marginLeft: '6px', fontSize: '0.85rem', fontWeight: 600 }}>
                      {billingCycle === 'annual' ? '/ year (2 mo free)' : '/ month'}
                    </span>
                  </div>

                  {/* Quota Highlights */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '1.25rem' }}>
                    <span style={{ 
                      background: isCurrent ? 'rgba(255,255,255,0.1)' : '#e2e8f0', 
                      color: isCurrent ? '#f1f5f9' : '#334155', 
                      padding: '3px 8px', 
                      borderRadius: '6px', 
                      fontSize: '0.75rem', 
                      fontWeight: 600 
                    }}>
                      🪑 {plan.maxSeats === -1 ? 'Unlimited' : `${plan.maxSeats}`} Seats
                    </span>
                    <span style={{ 
                      background: isCurrent ? 'rgba(255,255,255,0.1)' : '#e2e8f0', 
                      color: isCurrent ? '#f1f5f9' : '#334155', 
                      padding: '3px 8px', 
                      borderRadius: '6px', 
                      fontSize: '0.75rem', 
                      fontWeight: 600 
                    }}>
                      🚪 {plan.maxRooms === -1 ? 'Unlimited' : `${plan.maxRooms}`} Rooms
                    </span>
                    <span style={{ 
                      background: isCurrent ? 'rgba(255,255,255,0.1)' : '#e2e8f0', 
                      color: isCurrent ? '#f1f5f9' : '#334155', 
                      padding: '3px 8px', 
                      borderRadius: '6px', 
                      fontSize: '0.75rem', 
                      fontWeight: 600 
                    }}>
                      🏢 {plan.maxBranches === -1 ? 'Unlimited' : `${plan.maxBranches || 1}`} Branch{(plan.maxBranches || 1) > 1 ? 'es' : ''}
                    </span>
                    <span style={{ 
                      background: isCurrent ? 'rgba(255,255,255,0.1)' : '#e2e8f0', 
                      color: isCurrent ? '#f1f5f9' : '#334155', 
                      padding: '3px 8px', 
                      borderRadius: '6px', 
                      fontSize: '0.75rem', 
                      fontWeight: 600 
                    }}>
                      👥 {plan.maxStaff === -1 ? 'Unlimited' : `${plan.maxStaff || 1}`} Staff
                    </span>
                    <span style={{ 
                      background: plan.allowWhatsApp 
                        ? (isCurrent ? 'rgba(198, 254, 98, 0.2)' : 'rgba(16, 185, 129, 0.12)')
                        : (isCurrent ? 'rgba(255,255,255,0.06)' : 'rgba(100, 116, 139, 0.1)'), 
                      color: plan.allowWhatsApp 
                        ? (isCurrent ? '#C6FE62' : '#059669')
                        : (isCurrent ? '#94a3b8' : '#64748b'), 
                      padding: '3px 8px', 
                      borderRadius: '6px', 
                      fontSize: '0.75rem', 
                      fontWeight: 700 
                    }}>
                      💬 WhatsApp: {plan.allowWhatsApp ? 'Enabled (credits extra)' : 'Disabled'}
                    </span>
                  </div>

                  <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 2rem 0', flexGrow: 1, display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {plan.features?.map((f: string, idx: number) => (
                      <li key={idx} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', color: featureColor }}>
                        <Check size={16} style={{ color: isCurrent ? '#C6FE62' : '#10B981', flexShrink: 0 }} />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>

                  <Button 
                    variant={isCurrent ? 'outline' : 'primary'}
                    fullWidth
                    disabled={isCurrent || isCreatingSaaSPayment || isVerifyingSaaSPayment}
                    onClick={() => handlePayNow(plan)}
                    style={{
                      borderRadius: '12px',
                      padding: '12px 20px',
                      backgroundColor: isCurrent ? '#C6FE62' : '#E3E3E3',
                      borderColor: isCurrent ? '#C6FE62' : '#E3E3E3',
                      color: isCurrent ? '#000000' : '#232323',
                      fontWeight: 800,
                      cursor: isCurrent ? 'default' : 'pointer'
                    }}
                  >
                    {isCreatingSaaSPayment ? 'Initiating...' : isCurrent ? 'Active Plan' : 'Purchase Plan'}
                  </Button>
                </div>
              );
            })}
          </div>

          {/* Rules & Custom Enterprise Consultation Box */}
          <div style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 2px 4px rgba(0,0,0,0.02)',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            marginTop: '1.5rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#0f172a' }}>
                  Need More Scale or Custom Migration?
                </h4>
                <p style={{ margin: '4px 0 0 0', color: '#64748b', fontSize: '0.85rem' }}>
                  Tier 6 Custom Plan is available for &gt;500 physical seats, &gt;5 branches, custom migrations, or dedicated mobile apps.
                </p>
              </div>
              <a
                href="mailto:support@studyflow.com?subject=Custom%20Plan%20Inquiry"
                style={{
                  background: '#0f172a',
                  color: '#ffffff',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  padding: '10px 18px',
                  borderRadius: '10px',
                  textDecoration: 'none'
                }}
              >
                Contact Sales for Quotation
              </a>
            </div>

            <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '12px', display: 'flex', flexWrap: 'wrap', gap: '16px', fontSize: '0.8rem', color: '#64748b' }}>
              <span>💡 <strong>Additional 50 Seats:</strong> ₹150 / month</span>
              <span>👥 <strong>Additional Staff Account:</strong> ₹50 / month</span>
              <span>💬 <strong>WhatsApp Broadcasts:</strong> Prepaid message credits (pay as you go)</span>
              <span>🎁 <strong>Annual Billing:</strong> 2 Months Free applied automatically</span>
            </div>
          </div>
        </Box>
      )}

      {/* WhatsApp Connection Tab (Official API Coming Soon + QR Beta) */}
      {activeTab === 3 && (
        <WhatsAppConnectionSettings workspaceId={user?.workspaceId} />
      )}

      {/* CONFIRMATION MODAL */}
      <Modal
        isOpen={isSosConfirmOpen}
        onClose={() => setIsSosConfirmOpen(false)}
        title="⚠️ Confirm Emergency SOS Broadcast"
        maxWidth="sm"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', background: '#FEF2F2', padding: '16px', borderRadius: '12px', border: '1px solid #FEE2E2' }}>
            <AlertTriangle size={32} style={{ color: '#DC2626', flexShrink: 0 }} />
            <div>
              <h4 style={{ margin: 0, color: '#991B1B', fontWeight: 700, fontSize: '0.9rem' }}>Critical System Notice</h4>
              <p style={{ margin: '4px 0 0 0', color: '#7F1D1D', fontSize: '0.8rem', lineHeight: 1.4 }}>
                This is a real-time system broadcast. Triggering this will immediately push audio, visual, and text notifications to all active students in the selected branch.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', background: '#F8FAFC', padding: '16px', borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '0.85rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748B', fontWeight: 500 }}>Target Scope:</span>
              <span style={{ color: '#0F172A', fontWeight: 700 }}>
                {targetBranchId ? (branches?.find((b: any) => b.id === targetBranchId)?.name || 'Selected Branch') : 'All Branches (Workspace-wide)'}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748B', fontWeight: 500 }}>Alarm Type:</span>
              <span style={{ color: '#0F172A', fontWeight: 700 }}>
                {alarmType === 'FIRE' ? '🔥 Fire Alarm' :
                  alarmType === 'EARTHQUAKE' ? '🌋 Earthquake Alarm' :
                    alarmType === 'MEDICAL' ? '🚨 Medical Emergency' :
                      alarmType === 'SECURITY' ? '🔒 Security / Lockdown' : '🛠️ Drill / Test Alarm'}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748B', fontWeight: 500 }}>Evacuation Route:</span>
              <span style={{ color: '#0F172A', fontWeight: 700 }}>{exitGate}</span>
            </div>
            {customMsg.trim() && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', borderTop: '1px solid #E2E8F0', paddingTop: '8px', marginTop: '4px' }}>
                <span style={{ color: '#64748B', fontWeight: 500 }}>Custom Message:</span>
                <span style={{ color: '#0F172A', fontStyle: 'italic', background: '#ffffff', padding: '8px', borderRadius: '6px', border: '1px solid #F1F5F9' }}>
                  "{customMsg}"
                </span>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '8px' }}>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsSosConfirmOpen(false)}
              disabled={isTriggeringAlarm}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              style={{ backgroundColor: '#DC2626', borderColor: '#DC2626' }}
              disabled={isTriggeringAlarm}
              isLoading={isTriggeringAlarm}
              onClick={() => handleTriggerAlarm()}
            >
              🔥 Broadcast Alarm Now
            </Button>
          </div>
        </div>
      </Modal>
    </Box>
  );
}
