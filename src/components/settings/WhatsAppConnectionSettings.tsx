import React, { useState } from 'react';
import { Box, Card, Typography, TextField } from '@mui/material';
import { QrCode, ShieldCheck, RefreshCw, Unplug, Send, CheckCircle2, Clock } from 'lucide-react';
import { Button } from '../ui/Button';
import { useToast } from '../ui/ToastContext';
import { getErrorMessage } from '../../utils/errorUtils';
import {
  useGetWhatsAppQrSessionQuery,
  useCreateWhatsAppQrSessionMutation,
  useDeleteWhatsAppQrSessionMutation,
  useUpdateWhatsAppConnectionModeMutation,
  useSendWhatsAppQrMessageMutation,
} from '../../store/api/messaging';

interface WhatsAppConnectionSettingsProps {
  workspaceId?: string;
}

const STATUS_STYLES: Record<string, { bg: string; color: string; label: string }> = {
  CONNECTED: { bg: '#ECFDF5', color: '#047857', label: 'Connected' },
  QR_READY: { bg: '#EFF6FF', color: '#1D4ED8', label: 'Scan QR Code' },
  INITIALIZING: { bg: '#FEF3C7', color: '#B45309', label: 'Initializing...' },
  LOGGED_OUT: { bg: '#FEF2F2', color: '#B91C1C', label: 'Logged Out' },
  ERROR: { bg: '#FEF2F2', color: '#B91C1C', label: 'Error' },
  DISCONNECTED: { bg: '#F1F5F9', color: '#475569', label: 'Disconnected' },
};

export default function WhatsAppConnectionSettings({ workspaceId }: WhatsAppConnectionSettingsProps) {
  const { showToast } = useToast();
  const [testMobile, setTestMobile] = useState('');
  const [testMessage, setTestMessage] = useState('Hello from StudyFlow WhatsApp QR (beta)!');

  const { data: session, isFetching, refetch } = useGetWhatsAppQrSessionQuery(undefined, {
    skip: !workspaceId,
    pollingInterval: 3000,
  });

  const [createQrSession, { isLoading: isCreating }] = useCreateWhatsAppQrSessionMutation();
  const [disconnectQrSession, { isLoading: isDisconnecting }] = useDeleteWhatsAppQrSessionMutation();
  const [updateMode, { isLoading: isUpdatingMode }] = useUpdateWhatsAppConnectionModeMutation();
  const [sendQrMessage, { isLoading: isSendingTest }] = useSendWhatsAppQrMessageMutation();

  const status = session?.status || 'DISCONNECTED';
  const badge = STATUS_STYLES[status] || STATUS_STYLES.DISCONNECTED;
  const connectionMode = session?.connectionMode || 'QR_BETA';
  const officialApiEnabled = Boolean(session?.flags?.officialApiEnabled);

  const handleGenerateQr = async () => {
    try {
      await createQrSession(undefined).unwrap();
      showToast('QR session started. Scan with WhatsApp Linked Devices.', 'info');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to create WhatsApp QR session.'), 'error');
    }
  };

  const handleDisconnect = async () => {
    try {
      await disconnectQrSession(undefined).unwrap();
      showToast('WhatsApp QR session disconnected.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to disconnect QR session.'), 'error');
    }
  };

  const handleSelectMode = async (mode: 'QR_BETA' | 'OFFICIAL_API') => {
    if (mode === 'OFFICIAL_API' && !officialApiEnabled) {
      showToast('Official Meta WhatsApp Cloud API is coming soon. Using QR (beta) for now.', 'info');
      return;
    }
    try {
      await updateMode(mode).unwrap();
      showToast(
        mode === 'QR_BETA'
          ? 'Switched to Connect via QR (beta).'
          : 'Switched to Official Meta Cloud API.',
        'success',
      );
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not switch WhatsApp mode.'), 'error');
    }
  };

  const handleTestSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testMobile.trim() || !testMessage.trim()) {
      showToast('Enter both mobile number and message.', 'warning');
      return;
    }
    try {
      await sendQrMessage({ mobile: testMobile.trim(), message: testMessage.trim() }).unwrap();
      showToast('Message sent through active QR session!', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to send message via QR session.'), 'error');
    }
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {/* Two connection options */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
          gap: 2.5,
        }}
      >
        {/* Option 1: Official Meta Cloud API (Coming Soon) */}
        <Card
          onClick={() => handleSelectMode('OFFICIAL_API')}
          sx={{
            p: 3,
            border: connectionMode === 'OFFICIAL_API' ? '2px solid #2563EB' : '1px solid #E2E8F0',
            boxShadow: 'none',
            borderRadius: '14px',
            cursor: officialApiEnabled ? 'pointer' : 'not-allowed',
            opacity: officialApiEnabled ? 1 : 0.85,
            background: '#F8FAFC',
          }}
        >
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <ShieldCheck size={20} color="#2563EB" />
              <Typography sx={{ fontWeight: 700, fontSize: '1rem', color: '#0F172A' }}>
                Connect via Official API (coming soon)
              </Typography>
            </Box>
            <span
              style={{
                background: '#FEF3C7',
                color: '#92400E',
                fontSize: '0.72rem',
                fontWeight: 700,
                padding: '3px 10px',
                borderRadius: '9999px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <Clock size={12} /> Coming Soon
            </span>
          </Box>
          <Typography sx={{ fontSize: '0.875rem', color: '#475569', lineHeight: 1.6, mb: 2 }}>
            Meta WhatsApp Cloud API onboarding and webhook routing are preserved and ready. Connect your verified WhatsApp Business Account (WABA) once official credentials are enabled.
          </Typography>
          <Button
            type="button"
            variant="outline"
            disabled={!officialApiEnabled || isUpdatingMode}
            onClick={(e) => {
              e.stopPropagation();
              handleSelectMode('OFFICIAL_API');
            }}
          >
            {officialApiEnabled ? 'Use Official API' : 'Coming Soon (Meta Cloud API)'}
          </Button>
        </Card>

        {/* Option 2: Connect via QR (beta) */}
        <Card
          onClick={() => {
            if (connectionMode !== 'QR_BETA') handleSelectMode('QR_BETA');
          }}
          sx={{
            p: 3,
            border: connectionMode === 'QR_BETA' ? '2px solid #16A34A' : '1px solid #E2E8F0',
            boxShadow: 'none',
            borderRadius: '14px',
            background: '#FFFFFF',
          }}
        >
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <QrCode size={20} color="#16A34A" />
              <Typography sx={{ fontWeight: 700, fontSize: '1rem', color: '#0F172A' }}>
                Connect via QR (beta)
              </Typography>
            </Box>
            <span
              style={{
                background: badge.bg,
                color: badge.color,
                fontSize: '0.72rem',
                fontWeight: 700,
                padding: '3px 10px',
                borderRadius: '9999px',
              }}
            >
              {badge.label}
            </span>
          </Box>
          <Typography sx={{ fontSize: '0.875rem', color: '#475569', lineHeight: 1.6, mb: 2 }}>
            Link your WhatsApp mobile app by scanning a QR code using our isolated Baileys WhatsApp Web session module, wired into the backend → n8n flow.
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.25 }}>
            {status !== 'CONNECTED' ? (
              <Button
                type="button"
                variant="primary"
                isLoading={isCreating}
                disabled={isCreating}
                onClick={(e) => {
                  e.stopPropagation();
                  handleGenerateQr();
                }}
              >
                <QrCode size={16} />
                {status === 'QR_READY' ? 'Refresh QR Code' : 'Generate QR Code'}
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                isLoading={isDisconnecting}
                disabled={isDisconnecting}
                onClick={(e) => {
                  e.stopPropagation();
                  handleDisconnect();
                }}
                style={{ color: '#DC2626', borderColor: '#FECACA' }}
              >
                <Unplug size={16} />
                Disconnect Session
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              disabled={isFetching}
              onClick={(e) => {
                e.stopPropagation();
                refetch();
              }}
            >
              <RefreshCw size={15} />
              Refresh Status
            </Button>
          </Box>
        </Card>
      </Box>

      {/* QR Scan Panel / Connected Panel */}
      {status === 'QR_READY' && session?.qrDataUrl && (
        <Card sx={{ p: 3, border: '1px solid #BFDBFE', background: '#F8FAFC', boxShadow: 'none', borderRadius: '14px' }}>
          <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, alignItems: 'center', gap: 3 }}>
            <Box
              sx={{
                p: 1.5,
                background: '#FFFFFF',
                borderRadius: '12px',
                border: '1px solid #E2E8F0',
                flexShrink: 0,
              }}
            >
              <img
                src={session.qrDataUrl}
                alt="WhatsApp Web QR Code"
                style={{ width: 220, height: 220, display: 'block' }}
              />
            </Box>
            <Box>
              <Typography sx={{ fontWeight: 700, fontSize: '1.05rem', color: '#0F172A', mb: 1 }}>
                Scan this QR code with WhatsApp
              </Typography>
              <Typography sx={{ fontSize: '0.875rem', color: '#475569', lineHeight: 1.7 }}>
                1. Open <strong>WhatsApp</strong> on your phone.<br />
                2. Tap <strong>Menu (⋮)</strong> or <strong>Settings</strong> → <strong>Linked Devices</strong>.<br />
                3. Tap <strong>Link a Device</strong> and point your camera at this QR code.<br />
                4. Status will automatically update to <strong>Connected</strong> within a few seconds.
              </Typography>
            </Box>
          </Box>
        </Card>
      )}

      {status === 'CONNECTED' && (
        <Card sx={{ p: 3, border: '1px solid #A7F3D0', background: '#F0FDF4', boxShadow: 'none', borderRadius: '14px' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, mb: 2 }}>
            <CheckCircle2 size={22} color="#16A34A" />
            <Typography sx={{ fontWeight: 700, fontSize: '1rem', color: '#065F46' }}>
              WhatsApp QR Session Connected ({session?.phoneNumber || session?.displayName || 'Active'})
            </Typography>
          </Box>
          <form onSubmit={handleTestSend}>
            <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 1.5, alignItems: 'flex-start' }}>
              <TextField
                label="Recipient Mobile (e.g. 9876543210)"
                size="small"
                value={testMobile}
                onChange={(e) => setTestMobile(e.target.value)}
                sx={{ minWidth: 220, background: '#fff' }}
              />
              <TextField
                label="Test Message"
                size="small"
                fullWidth
                value={testMessage}
                onChange={(e) => setTestMessage(e.target.value)}
                sx={{ background: '#fff' }}
              />
              <Button type="submit" variant="primary" isLoading={isSendingTest} disabled={isSendingTest}>
                <Send size={15} />
                Send Test
              </Button>
            </Box>
          </form>
        </Card>
      )}

      {session?.lastError && (
        <Card sx={{ p: 2, border: '1px solid #FECACA', background: '#FEF2F2', boxShadow: 'none', borderRadius: '10px' }}>
          <Typography sx={{ fontSize: '0.85rem', color: '#B91C1C', fontWeight: 600 }}>
            Session Notice: {session.lastError}
          </Typography>
        </Card>
      )}
    </Box>
  );
}
