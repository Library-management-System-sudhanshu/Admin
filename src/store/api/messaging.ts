import { baseApi } from './baseApi';

export const messagingApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getWhatsAppTemplates: builder.query({
      query: () => 'whatsapp/templates',
      providesTags: ['WhatsAppTemplates'],
    }),
    createWhatsAppTemplate: builder.mutation({
      query: (data) => ({
        url: 'whatsapp/templates',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (_result, error) => error ? [] : ['WhatsAppTemplates'],
    }),
    sendWhatsAppBroadcast: builder.mutation({
      query: (data) => ({
        url: 'whatsapp/broadcast',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (_result, error) => error ? [] : ['WhatsAppLogs'],
    }),
    sendWhatsAppTestMessage: builder.mutation({
      query: (data: { mobile: string; message: string }) => ({
        url: 'whatsapp/test-send',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (_result, error) => error ? [] : ['WhatsAppLogs'],
    }),
    getWhatsAppLogs: builder.query({
      query: () => 'whatsapp/logs',
      providesTags: ['WhatsAppLogs'],
    }),
    getWhatsAppQrSession: builder.query({
      query: () => 'whatsapp/qr/session',
      providesTags: ['WhatsAppQrSession'],
    }),
    createWhatsAppQrSession: builder.mutation({
      query: () => ({
        url: 'whatsapp/qr/session',
        method: 'POST',
      }),
      invalidatesTags: (_result, error) => (error ? [] : ['WhatsAppQrSession']),
    }),
    deleteWhatsAppQrSession: builder.mutation({
      query: () => ({
        url: 'whatsapp/qr/session',
        method: 'DELETE',
      }),
      invalidatesTags: (_result, error) => (error ? [] : ['WhatsAppQrSession']),
    }),
    updateWhatsAppConnectionMode: builder.mutation({
      query: (connectionMode: 'QR_BETA' | 'OFFICIAL_API') => ({
        url: 'whatsapp/qr/mode',
        method: 'PATCH',
        body: { connectionMode },
      }),
      invalidatesTags: (_result, error) => (error ? [] : ['WhatsAppQrSession']),
    }),
    sendWhatsAppQrMessage: builder.mutation({
      query: (data: { mobile: string; message: string }) => ({
        url: 'whatsapp/qr/send',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (_result, error) => (error ? [] : ['WhatsAppLogs']),
    }),
    sendSmsBroadcast: builder.mutation({
      query: (data) => ({
        url: 'sms/broadcast',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (_result, error) => error ? [] : ['SmsLogs'],
    }),
    getSmsLogs: builder.query({
      query: () => 'sms/logs',
      providesTags: ['SmsLogs'],
    }),
    sendEmailBroadcast: builder.mutation({
      query: (data) => ({
        url: 'email/broadcast',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (_result, error) => error ? [] : ['EmailLogs', 'EmailStats'],
    }),
    getEmailLogs: builder.query({
      query: () => 'email/logs',
      providesTags: ['EmailLogs'],
    }),
    getEmailStats: builder.query({
      query: () => 'email/stats',
      providesTags: ['EmailStats'],
    }),
    getEmailDomain: builder.query({
      query: (name = 'trishulindustries.online') => `email/domain?name=${encodeURIComponent(name)}`,
      providesTags: ['EmailDomain'],
    }),
    verifyEmailDomain: builder.mutation({
      query: (id) => ({
        url: 'email/domain/verify',
        method: 'POST',
        body: { id },
      }),
      invalidatesTags: (_result, error) => error ? [] : ['EmailDomain'],
    }),
    updateEmailDomain: builder.mutation({
      query: (data) => ({
        url: 'email/domain/update',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (_result, error) => error ? [] : ['EmailDomain'],
    }),
  }),
});

export const {
  useGetWhatsAppTemplatesQuery,
  useCreateWhatsAppTemplateMutation,
  useSendWhatsAppBroadcastMutation,
  useSendWhatsAppTestMessageMutation,
  useGetWhatsAppLogsQuery,
  useGetWhatsAppQrSessionQuery,
  useCreateWhatsAppQrSessionMutation,
  useDeleteWhatsAppQrSessionMutation,
  useUpdateWhatsAppConnectionModeMutation,
  useSendWhatsAppQrMessageMutation,
  useSendSmsBroadcastMutation,
  useGetSmsLogsQuery,
  useSendEmailBroadcastMutation,
  useGetEmailLogsQuery,
  useGetEmailStatsQuery,
  useGetEmailDomainQuery,
  useVerifyEmailDomainMutation,
  useUpdateEmailDomainMutation
} = messagingApi;
