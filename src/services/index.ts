import apiClient, { API_BASE_URL } from './api';

export const authService = {
  login: async (email: string, password: string) => {
    const res = await apiClient.post('/auth/login', { email, password });
    return res.data;
  },
  resetPassword: async (email: string, newPassword: string) => {
    const res = await apiClient.post('/auth/reset-password', { email, newPassword });
    return res.data;
  },
  registerPG: async (data: any) => {
    const res = await apiClient.post('/auth/register-pg', data);
    return res.data;
  },
  createSubscriptionOrder: async (data: any) => {
    const res = await apiClient.post('/razorpay/subscription/create-order', data);
    return res.data;
  },
  verifySubscriptionPayment: async (data: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) => {
    const res = await apiClient.post('/razorpay/subscription/verify', data);
    return res.data;
  },
  cancelSubscriptionOrder: async (data: {
    razorpay_order_id: string;
    razorpay_payment_id?: string;
    code?: string;
    reason?: string;
  }) => {
    const res = await apiClient.post('/razorpay/subscription/cancel-order', data);
    return res.data;
  },
  getMe: async () => {
    const res = await apiClient.get('/auth/me');
    return res.data;
  },
  updateProfile: async (data: {
    name?: string;
    phone?: string;
    password?: string;
    permanentAddress?: string;
    occupation?: string;
    companyOrCollege?: string;
    emergencyContactName?: string;
    emergencyContactNumber?: string;
    attendanceNotificationConsent?: boolean;
  }) => {
    const res = await apiClient.put('/auth/profile', data);
    return res.data;
  },
  uploadProfilePhoto: async (imageBase64: string, fileName?: string) => {
    const res = await apiClient.post('/auth/profile-photo', { imageBase64, fileName });
    return res.data;
  },
  removeProfilePhoto: async () => {
    const res = await apiClient.delete('/auth/profile-photo');
    return res.data;
  },
};

export const propertyService = {
  getAll: async () => {
    const res = await apiClient.get('/properties');
    return res.data.properties;
  },
  getById: async (id: string) => {
    const res = await apiClient.get(`/properties/${id}`);
    return res.data;
  },
  create: async (data: any) => {
    const res = await apiClient.post('/properties', data);
    return res.data.property;
  },
  update: async (id: string, data: any) => {
    const res = await apiClient.put(`/properties/${id}`, data);
    return res.data.property;
  },
  delete: async (id: string) => {
    const res = await apiClient.delete(`/properties/${id}`);
    return res.data;
  },
};

export const roomService = {
  getRooms: async (propertyId?: string) => {
    const res = await apiClient.get('/rooms', { params: { propertyId } });
    return res.data.rooms;
  },
  getRoomById: async (id: string) => {
    const res = await apiClient.get(`/rooms/${id}`);
    return res.data.room;
  },
  createRoom: async (data: any) => {
    const res = await apiClient.post('/rooms', data);
    return res.data.room;
  },
  updateRoom: async (id: string, data: any) => {
    const res = await apiClient.put(`/rooms/${id}`, data);
    return res.data.room;
  },
  getBeds: async (propertyId?: string, roomId?: string) => {
    const res = await apiClient.get('/beds', { params: { propertyId, roomId } });
    return res.data.beds;
  },
  allocateBed: async (bedId: string, residentId: string) => {
    const res = await apiClient.post('/beds/action', { action: 'allocate', bedId, residentId });
    return res.data;
  },
  vacateBed: async (bedId: string) => {
    const res = await apiClient.post('/beds/action', { action: 'vacate', bedId });
    return res.data;
  },
};

export const residentService = {
  getAll: async (params?: { propertyId?: string; status?: string; search?: string }) => {
    const res = await apiClient.get('/residents', { params });
    return res.data.residents;
  },
  getById: async (id: string) => {
    const res = await apiClient.get(`/residents/${id}`);
    return res.data.resident;
  },
  register: async (data: any) => {
    const res = await apiClient.post('/residents', data);
    return res.data.resident;
  },
  update: async (id: string, data: any) => {
    const res = await apiClient.put(`/residents/${id}`, data);
    return res.data.resident;
  },
  checkout: async (id: string, data: any) => {
    const res = await apiClient.post(`/residents/${id}`, data);
    return res.data;
  },
};

export const documentService = {
  getByResident: async (residentId?: string) => {
    const res = await apiClient.get('/documents', { params: { residentId } });
    return res.data.documents;
  },
  upload: async (formData: FormData) => {
    const res = await apiClient.post('/documents', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.document;
  },
  verify: async (id: string) => {
    const res = await apiClient.post(`/documents/${id}/verify`, { action: 'verify' });
    return res.data.document;
  },
  reject: async (id: string, rejectionReason: string) => {
    const res = await apiClient.post(`/documents/${id}/verify`, { action: 'reject', rejectionReason });
    return res.data.document;
  },
  getFileUrl: (id: string) => {
    const token = localStorage.getItem('pg_auth_token') || localStorage.getItem('token');
    const baseUrl = `${API_BASE_URL}/documents/${id}/file`;
    return token ? `${baseUrl}?token=${encodeURIComponent(token)}` : baseUrl;
  },
};

export const rentService = {
  getRentRecords: async (params?: { propertyId?: string; residentId?: string; rentMonth?: string; status?: string }) => {
    const res = await apiClient.get('/rent', { params });
    return res.data.rentRecords;
  },
  generateRent: async (billingMonth: string) => {
    const res = await apiClient.post('/rent', { billingMonth });
    return res.data;
  },
  adjustRent: async (data: { rentRecordId: string; adjustmentAmount: number; adjustmentReason: string }) => {
    const res = await apiClient.put('/rent', data);
    return res.data.rentRecord;
  },
};

export const tenantUpiService = {
  createUpiIntent: async (data: { bookingId?: string; rentRecordId?: string }) => {
    const res = await apiClient.post('/tenant-payments/create-upi-intent', data);
    return res.data;
  },
  getUpiIntents: async (params?: { bookingId?: string; rentRecordId?: string }) => {
    const res = await apiClient.get('/tenant-payments/upi-intents', { params });
    return res.data.payments;
  },
  verifyUpiStatus: async (data: { transactionReference: string }) => {
    const res = await apiClient.post('/tenant-payments/verify-upi-status', data);
    return res.data;
  },
};

export const paymentService = {
  getPaymentPlans: async (params?: { residentId?: string; rentRecordId?: string }) => {
    const res = await apiClient.get('/payments/plans', { params });
    return res.data;
  },
  getSubmissions: async (params?: { status?: string; residentId?: string }) => {
    const res = await apiClient.get('/payments', { params });
    return res.data.payments;
  },
  submitPayment: async (formData: FormData) => {
    const res = await apiClient.post('/payments', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.submission;
  },
  approvePayment: async (id: string) => {
    const res = await apiClient.post(`/payments/${id}/verify`, { action: 'approve' });
    return res.data;
  },
  rejectPayment: async (id: string, rejectionReason: string) => {
    const res = await apiClient.post(`/payments/${id}/verify`, { action: 'reject', rejectionReason });
    return res.data;
  },
  recordCash: async (data: { residentId: string; rentRecordId?: string; rentMonth?: string; paymentDate?: string; amount: number; remarks?: string; planType?: string }) => {
    const res = await apiClient.post('/payments/cash', data);
    return res.data;
  },
  createRazorpayOrder: async (data: {
    rentRecordId?: string;
    securityDepositId?: string;
    residentId?: string;
    paymentPurpose?: 'MONTHLY_RENT' | 'QUARTERLY_RENT' | 'YEARLY_RENT' | 'SECURITY_DEPOSIT' | 'RENT_AND_DEPOSIT' | 'OTHER';
    planType?: 'monthly' | 'quarterly' | 'yearly';
  }) => {
    const res = await apiClient.post('/razorpay/create-order', data);
    return res.data;
  },
  verifyRazorpayPayment: async (data: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) => {
    const res = await apiClient.post('/razorpay/verify', data);
    return res.data;
  },
  cancelRazorpayOrder: async (data: {
    razorpay_order_id: string;
    razorpay_payment_id?: string;
    code?: string;
    reason?: string;
  }) => {
    const res = await apiClient.post('/razorpay/cancel-order', data);
    return res.data;
  },
  getRazorpayTransactions: async (params?: { status?: string; residentId?: string }) => {
    const res = await apiClient.get('/razorpay/transactions', { params });
    return res.data.transactions;
  },
  getReceipts: async (params?: { residentId?: string; propertyId?: string }) => {
    const res = await apiClient.get('/receipts', { params });
    return res.data.receipts;
  },
  downloadReceiptPdf: async (id: string, receiptNumber?: string) => {
    const res = await apiClient.get(`/receipts/${id}/pdf`, {
      responseType: 'blob',
    });
    const blob = new Blob([res.data], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Receipt_${receiptNumber || id}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  },
};

export const depositService = {
  getDeposits: async (params?: { propertyId?: string; residentId?: string }) => {
    const res = await apiClient.get('/deposits', { params });
    return res.data.deposits;
  },
  recordPayment: async (data: { depositId: string; amount: number; paymentMethod: string; transactionReference?: string; notes?: string }) => {
    const res = await apiClient.post('/deposits', data);
    return res.data;
  },
};

export const complaintService = {
  getAll: async (params?: { propertyId?: string; residentId?: string; status?: string }) => {
    const res = await apiClient.get('/complaints', { params });
    return res.data.complaints;
  },
  create: async (data: any) => {
    const res = await apiClient.post('/complaints', data);
    return res.data.complaint;
  },
  updateStatus: async (id: string, data: any) => {
    const res = await apiClient.put(`/complaints/${id}`, data);
    return res.data.complaint;
  },
};

export const notificationService = {
  getAll: async () => {
    const res = await apiClient.get('/notifications');
    return res.data;
  },
  markRead: async (notificationId: string) => {
    const res = await apiClient.post('/notifications', { action: 'mark-read', notificationId });
    return res.data;
  },
  markAllRead: async () => {
    const res = await apiClient.post('/notifications', { action: 'read-all' });
    return res.data;
  },
  registerFcm: async (fcmToken: string) => {
    const res = await apiClient.post('/notifications', { action: 'register-fcm', fcmToken });
    return res.data;
  },
  sendNotification: async (data: { title: string; message: string; type?: string; targetResidentId?: string }) => {
    const res = await apiClient.post('/notifications', { action: 'send', ...data });
    return res.data;
  },
  triggerCronReminders: async () => {
    const res = await apiClient.post('/cron/reminders');
    return res.data;
  },
};

export const reportService = {
  getDashboardStats: async (propertyId?: string, month?: string) => {
    const res = await apiClient.get('/reports', { params: { type: 'dashboard', propertyId, month } });
    return res.data;
  },
  getRentReport: async (params?: { propertyId?: string; month?: string }) => {
    const res = await apiClient.get('/reports', { params: { type: 'rent', ...params } });
    return res.data.report;
  },
  getCollectionReport: async (params?: { propertyId?: string }) => {
    const res = await apiClient.get('/reports', { params: { type: 'collection', ...params } });
    return res.data.report;
  },
  downloadRentExcel: async (month?: string) => {
    const res = await apiClient.get('/reports', {
      params: { type: 'rent', format: 'excel', month },
      responseType: 'blob',
    });
    const blob = new Blob([res.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Rent_Report_${month || 'All'}.xlsx`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  },
  downloadCollectionExcel: async () => {
    const res = await apiClient.get('/reports', {
      params: { type: 'collection', format: 'excel' },
      responseType: 'blob',
    });
    const blob = new Blob([res.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Payment_Receipts_Ledger.xlsx';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  },
};

export const settingsService = {
  getSettings: async () => {
    const res = await apiClient.get('/settings');
    return res.data.settings;
  },
  getFullSettings: async () => {
    const res = await apiClient.get('/settings');
    return res.data;
  },
  updateSettings: async (data: any) => {
    const res = await apiClient.put('/settings', data);
    return res.data.settings;
  },
};

export const messService = {
  getMenu: async (propertyId?: string) => {
    const res = await apiClient.get('/mess', { params: { propertyId } });
    return res.data.menus;
  },
  updateMenu: async (data: any) => {
    const res = await apiClient.post('/mess', data);
    return res.data.menu;
  },
  getAttendance: async (date?: string, propertyId?: string) => {
    const res = await apiClient.get('/mess/attendance', { params: { date, propertyId } });
    return res.data;
  },
  submitAttendance: async (data: { date: string; havingBreakfast: boolean; havingLunch: boolean; havingDinner: boolean; propertyId?: string }) => {
    const res = await apiClient.post('/mess/attendance', data);
    return res.data.attendance;
  },
};

export const guestService = {
  getPasses: async (params?: { status?: string; propertyId?: string }) => {
    const res = await apiClient.get('/guests', { params });
    return res.data.passes;
  },
  createPass: async (data: { guestName: string; guestPhone: string; relation: string; visitDate: string; isOvernight: boolean; propertyId?: string }) => {
    const res = await apiClient.post('/guests', data);
    return res.data.pass;
  },
  updateStatus: async (passId: string, status: string, adminRemarks?: string) => {
    const res = await apiClient.patch('/guests', { passId, status, adminRemarks });
    return res.data.pass;
  },
};

export const electricityService = {
  getReadings: async (params?: { roomId?: string; billingMonth?: string; propertyId?: string }) => {
    const res = await apiClient.get('/electricity', { params });
    return res.data.readings;
  },
  saveReading: async (data: { propertyId: string; roomId: string; billingMonth: string; previousReading: number; currentReading: number; ratePerUnit?: number; notes?: string }) => {
    const res = await apiClient.post('/electricity', data);
    return res.data.record;
  },
  billResident: async (data: { residentId: string; rentMonth: string; unitsConsumed?: number; ratePerUnit?: number; fixedAmount?: number; notes?: string }) => {
    const res = await apiClient.post('/electricity/bill-resident', data);
    return res.data;
  },
  billRoom: async (formData: FormData) => {
    const res = await apiClient.post('/electricity/bill-room', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
};

export const vendorService = {
  getOverview: async () => {
    const res = await apiClient.get('/vendor/overview');
    return res.data;
  },
  getOrganizations: async (params?: { search?: string; status?: string }) => {
    const res = await apiClient.get('/vendor/organizations', { params });
    return res.data.organizations;
  },
  updateOrganization: async (data: { organizationId: string; action: string; planId?: string; extendDays?: number }) => {
    const res = await apiClient.patch('/vendor/organizations', data);
    return res.data;
  },
  getTickets: async () => {
    const res = await apiClient.get('/vendor/support');
    return res.data.tickets;
  },
  updateTicket: async (data: { ticketId: string; status?: string; responseMessage?: string }) => {
    const res = await apiClient.patch('/vendor/support', data);
    return res.data;
  },
  createTicket: async (data: { category: string; subject: string; description: string; priority?: string }) => {
    const res = await apiClient.post('/vendor/support', data);
    return res.data;
  },
};

export const subscriptionService = {
  getPlans: async () => {
    const res = await apiClient.get('/subscriptions/plans');
    return res.data.plans;
  },
  savePlan: async (data: any) => {
    const res = await apiClient.post('/subscriptions/plans', data);
    return res.data;
  },
  getMySubscription: async () => {
    const res = await apiClient.get('/razorpay/subscription/status');
    return res.data;
  },
  createRenewalOrder: async (data?: { planId?: string; billingCycle?: 'monthly' | 'yearly' }) => {
    const res = await apiClient.post('/razorpay/subscription/renew/create-order', data || {});
    return res.data;
  },
  verifyRenewalPayment: async (data: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) => {
    const res = await apiClient.post('/razorpay/subscription/renew/verify', data);
    return res.data;
  },
  cancelRenewalOrder: async (data: {
    razorpay_order_id: string;
    razorpay_payment_id?: string;
    code?: string;
    reason?: string;
  }) => {
    const res = await apiClient.post('/razorpay/subscription/renew/cancel-order', data);
    return res.data;
  },
};

export const attendanceService = {
  getSettings: async (propertyId?: string) => {
    const res = await apiClient.get('/attendance/settings', { params: { propertyId } });
    return res.data;
  },
  saveSettings: async (data: {
    propertyId?: string;
    enabled?: boolean;
    openingTime?: string;
    deadlineTime?: string;
    timezone?: string;
    reminderEnabled?: boolean;
    reminderBeforeMinutes?: number;
    parentNotificationsEnabled?: boolean;
    notificationChannel?: 'SMS' | 'WHATSAPP' | 'BOTH';
    autoFinalizeEnabled?: boolean;
  }) => {
    const res = await apiClient.post('/attendance/settings', data);
    return res.data;
  },
  getSession: async (params?: {
    propertyId?: string;
    date?: string;
    floor?: string;
    roomId?: string;
    status?: string;
  }) => {
    const res = await apiClient.get('/attendance/session', { params });
    return res.data;
  },
  markAttendance: async (data: {
    tenantId: string;
    propertyId?: string;
    attendanceDate?: string;
    status: 'Present' | 'Absent' | 'On Leave' | 'Late Return' | 'Not Marked';
    remarks?: string;
    isCorrection?: boolean;
    leaveDetails?: {
      reason?: string;
      startDate?: string;
      expectedReturnDate?: string;
      approvalStatus?: 'Pending' | 'Approved' | 'Rejected';
    };
    lateReturnDetails?: {
      returnedAt?: string;
      remarks?: string;
    };
  }) => {
    const res = await apiClient.post('/attendance/mark', data);
    return res.data;
  },
  bulkMarkAttendance: async (data: {
    propertyId?: string;
    attendanceDate?: string;
    tenantIds: string[];
    status: 'Present' | 'Absent' | 'Not Marked';
    remarks?: string;
    confirmed: boolean;
  }) => {
    const res = await apiClient.post('/attendance/bulk-mark', data);
    return res.data;
  },
  finalizeSession: async (data: {
    propertyId?: string;
    attendanceDate?: string;
    allowUnmarkedException?: boolean;
    finalizationNotes?: string;
  }) => {
    const res = await apiClient.post('/attendance/finalize', data);
    return res.data;
  },
  retryNotification: async (logId: string) => {
    const res = await apiClient.post('/attendance/notifications/retry', { logId });
    return res.data;
  },
  getHistory: async (params?: {
    propertyId?: string;
    tenantId?: string;
    status?: string;
    month?: string;
    startDate?: string;
    endDate?: string;
    page?: number;
    limit?: number;
  }) => {
    const res = await apiClient.get('/attendance/history', { params });
    return res.data;
  },
  getReport: async (params?: {
    reportType?: string;
    propertyId?: string;
    date?: string;
    month?: string;
    tenantId?: string;
  }) => {
    const res = await apiClient.get('/attendance/report', { params });
    return res.data;
  },
  downloadReportExcel: async (params?: {
    reportType?: string;
    propertyId?: string;
    date?: string;
    month?: string;
  }) => {
    const res = await apiClient.get('/attendance/report', {
      params: { ...params, format: 'excel' },
      responseType: 'blob',
    });
    const blob = new Blob([res.data], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Night_Attendance_${params?.reportType || 'daily'}_${params?.date || params?.month || 'Report'}.xlsx`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  },
  getCorrectionRequests: async (params?: { propertyId?: string; status?: string }) => {
    const res = await apiClient.get('/attendance/correction-requests', { params });
    return res.data.requests;
  },
  reviewCorrectionRequest: async (data: {
    requestId: string;
    action: 'approve' | 'reject';
    reviewRemarks?: string;
  }) => {
    const res = await apiClient.post('/attendance/correction-review', data);
    return res.data;
  },
  // Tenant read-only & correction request APIs
  getMyAttendance: async (params?: {
    month?: string;
    startDate?: string;
    endDate?: string;
    page?: number;
    limit?: number;
  }) => {
    const res = await apiClient.get('/attendance/my-history', { params });
    return res.data;
  },
  submitCorrectionRequest: async (data: {
    attendanceId: string;
    requestedStatus: 'Present' | 'On Leave' | 'Late Return';
    reason: string;
  }) => {
    const res = await apiClient.post('/attendance/correction-request', data);
    return res.data;
  },
};

export const expenseService = {
  getDashboard: async (params?: {
    propertyId?: string;
    month?: string;
    year?: string;
    startDate?: string;
    endDate?: string;
    categoryId?: string;
    paymentStatus?: string;
  }) => {
    const res = await apiClient.get('/expenses/dashboard', { params });
    return res.data;
  },
  listExpenses: async (params?: {
    propertyId?: string;
    month?: string;
    year?: string;
    startDate?: string;
    endDate?: string;
    categoryId?: string;
    expenseSection?: string;
    serviceProviderId?: string;
    staffProfileId?: string;
    billingPeriod?: string;
    paymentStatus?: string;
    search?: string;
    includeArchived?: boolean;
    page?: number;
    limit?: number;
  }) => {
    const res = await apiClient.get('/expenses', { params });
    return res.data;
  },
  getPreviousBills: async (params: {
    propertyId: string;
    categoryId?: string;
    consumerAccountNumber?: string;
    limit?: number;
  }) => {
    const res = await apiClient.get('/expenses', { params: { ...params, previousBills: true } });
    return res.data.previousBills || [];
  },
  getExpenseById: async (id: string) => {
    const res = await apiClient.get(`/expenses/${id}`);
    return res.data;
  },
  createExpense: async (data: FormData | Record<string, any>) => {
    const isForm = typeof FormData !== 'undefined' && data instanceof FormData;
    const res = await apiClient.post(
      '/expenses',
      data,
      isForm ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined
    );
    return res.data;
  },
  updateExpense: async (id: string, data: FormData | Record<string, any>) => {
    const isForm = typeof FormData !== 'undefined' && data instanceof FormData;
    const res = await apiClient.put(
      `/expenses/${id}`,
      data,
      isForm ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined
    );
    return res.data;
  },
  archiveOrDeleteExpense: async (id: string, mode: 'archive' | 'delete' = 'archive') => {
    const res = await apiClient.delete(`/expenses/${id}`, { params: { mode } });
    return res.data;
  },
  confirmExpense: async (id: string) => {
    const res = await apiClient.post(`/expenses/${id}/confirm`);
    return res.data;
  },
  recordPayment: async (
    expenseId: string,
    data:
      | FormData
      | {
          amount: number;
          paymentMethod: 'Cash' | 'UPI' | 'Bank Transfer' | 'Card' | 'Other';
          paymentReference?: string;
          paymentDate?: string;
          notes?: string;
          idempotencyKey?: string;
        }
  ) => {
    const isForm = typeof FormData !== 'undefined' && data instanceof FormData;
    const res = await apiClient.post(
      `/expenses/${expenseId}/payments`,
      data,
      isForm ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined
    );
    return res.data;
  },
  initiateExpenseUpiPayment: async (
    expenseId: string,
    data: { payeeUpiId: string; payeeName?: string; amount?: number; notes?: string }
  ) => {
    const res = await apiClient.post(`/expenses/${expenseId}/upi-intent`, data);
    return res.data;
  },
  confirmPayment: async (
    paymentId: string,
    data:
      | FormData
      | {
          action: 'confirm' | 'fail';
          paymentReference?: string;
          notes?: string;
        }
  ) => {
    const isForm = typeof FormData !== 'undefined' && data instanceof FormData;
    const res = await apiClient.post(
      `/expenses/payments/${paymentId}/confirm`,
      data,
      isForm ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined
    );
    return res.data;
  },
  correctPayment: async (
    paymentId: string,
    data: {
      amount?: number;
      paymentMethod?: string;
      paymentReference?: string;
      paymentStatus?: 'PENDING' | 'CONFIRMED' | 'FAILED' | 'REVERSED';
      reason: string;
    }
  ) => {
    const res = await apiClient.post(`/expenses/payments/${paymentId}/correct`, data);
    return res.data;
  },
  listUnifiedPayments: async (params?: {
    propertyId?: string;
    month?: string;
    year?: string;
    startDate?: string;
    endDate?: string;
    categoryId?: string;
    paymentMethod?: string;
    paymentStatus?: string;
    expenseSection?: string;
    page?: number;
    limit?: number;
  }) => {
    const res = await apiClient.get('/expenses/payments', { params });
    return res.data;
  },
  getPaymentHistory: async (expenseId: string) => {
    const res = await apiClient.get(`/expenses/${expenseId}/payments`);
    return res.data;
  },
  getAttachmentUrl: (expenseId: string) => {
    const token = localStorage.getItem('pg_auth_token') || '';
    return `${API_BASE_URL}/expenses/${expenseId}/attachment?token=${encodeURIComponent(token)}`;
  },
  getPrivateFileUrl: (filePath: string) => {
    const token = localStorage.getItem('pg_auth_token') || '';
    return `${API_BASE_URL}/expenses/files?path=${encodeURIComponent(filePath)}&token=${encodeURIComponent(token)}`;
  },
  listCategories: async (params?: { includeInactive?: boolean; propertyId?: string }) => {
    const res = await apiClient.get('/expenses/categories', { params });
    return res.data.categories;
  },
  createCategory: async (data: {
    name: string;
    description?: string;
    categoryScope?: 'general' | 'utility_bill' | 'service_provider' | 'salary';
  }) => {
    const res = await apiClient.post('/expenses/categories', data);
    return res.data.category;
  },
  updateCategory: async (id: string, data: { name?: string; description?: string; isActive?: boolean }) => {
    const res = await apiClient.put(`/expenses/categories/${id}`, data);
    return res.data.category;
  },
  deleteCategory: async (id: string) => {
    const res = await apiClient.delete(`/expenses/categories/${id}`);
    return res.data;
  },
  listRecurring: async (propertyId?: string) => {
    const res = await apiClient.get('/expenses/recurring', { params: { propertyId } });
    return res.data.rules;
  },
  createRecurring: async (data: any) => {
    const res = await apiClient.post('/expenses/recurring', data);
    return res.data.rule;
  },
  updateRecurring: async (id: string, data: any) => {
    const res = await apiClient.put(`/expenses/recurring/${id}`, data);
    return res.data.rule;
  },
  runRecurringSync: async (propertyId?: string, forceMonthEndSummary?: boolean) => {
    const res = await apiClient.post('/expenses/recurring/generate', {
      propertyId,
      forceMonthEndSummary,
    });
    return res.data;
  },
  getReports: async (params?: {
    reportType?: string;
    propertyId?: string;
    month?: string;
    year?: string;
    startDate?: string;
    endDate?: string;
    categoryId?: string;
    paymentStatus?: string;
    expenseSection?: string;
  }) => {
    const res = await apiClient.get('/expenses/reports', { params });
    return res.data;
  },
  downloadReport: async (
    format: 'excel' | 'csv',
    params?: {
      reportType?: string;
      propertyId?: string;
      month?: string;
      year?: string;
      startDate?: string;
      endDate?: string;
      categoryId?: string;
      paymentStatus?: string;
      expenseSection?: string;
    }
  ) => {
    const res = await apiClient.get('/expenses/reports', {
      params: { ...params, format },
      responseType: 'blob',
    });
    const mime =
      format === 'excel'
        ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        : 'text/csv;charset=utf-8;';
    const ext = format === 'excel' ? 'xlsx' : 'csv';
    const blob = new Blob([res.data], { type: mime });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `HostTech_Expenses_${params?.reportType || 'monthly'}_${params?.month || params?.year || 'Report'}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  },
  // Staff Management & Salary Payroll Tracker
  getStaffSalaryTracker: async (params?: {
    propertyId?: string;
    month?: string;
    role?: string;
    status?: 'active' | 'inactive' | 'all';
    includeInactive?: boolean;
    search?: string;
  }) => {
    const res = await apiClient.get('/expenses/staff', { params });
    return res.data;
  },
  getStaffDetails: async (staffId: string) => {
    const res = await apiClient.get(`/expenses/staff/${staffId}`);
    return res.data;
  },
  createStaff: async (data: FormData | Record<string, any>) => {
    const isForm = typeof FormData !== 'undefined' && data instanceof FormData;
    const res = await apiClient.post(
      '/expenses/staff',
      data,
      isForm ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined
    );
    return res.data.staff;
  },
  updateStaff: async (id: string, data: FormData | Record<string, any>) => {
    const isForm = typeof FormData !== 'undefined' && data instanceof FormData;
    const res = await apiClient.put(
      `/expenses/staff/${id}`,
      data,
      isForm ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined
    );
    return res.data.staff;
  },
  deactivateStaff: async (id: string) => {
    const res = await apiClient.delete(`/expenses/staff/${id}`);
    return res.data;
  },
  generateMonthlySalaryDues: async (data: {
    month?: string;
    propertyId?: string;
    staffIds?: string[];
    adjustments?: Record<string, any>;
  }) => {
    const res = await apiClient.post('/expenses/staff/generate-dues', data);
    return res.data;
  },
  initiateStaffSalaryUpi: async (
    staffId: string,
    data: {
      month?: string;
      amount?: number;
      daysWorked?: number;
      bonusAmount?: number;
      advanceDeduction?: number;
      otherDeductions?: number;
      adjustmentReason?: string;
      overridePayableAmount?: number;
      notes?: string;
    }
  ) => {
    const res = await apiClient.post(`/expenses/staff/${staffId}/upi-intent`, data);
    return res.data;
  },
  payStaffSalary: async (staffId: string, data: FormData | Record<string, any>) => {
    const isForm = typeof FormData !== 'undefined' && data instanceof FormData;
    const res = await apiClient.post(
      `/expenses/staff/${staffId}/pay`,
      data,
      isForm ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined
    );
    return res.data;
  },
  // Service Providers & Contractors
  listServiceProviders: async (params?: {
    propertyId?: string;
    categoryName?: string;
    status?: 'active' | 'inactive' | 'all';
    search?: string;
    month?: string;
  }) => {
    const res = await apiClient.get('/expenses/providers', { params });
    return res.data;
  },
  getServiceProviderDetails: async (providerId: string) => {
    const res = await apiClient.get(`/expenses/providers/${providerId}`);
    return res.data;
  },
  createServiceProvider: async (data: FormData | Record<string, any>) => {
    const isForm = typeof FormData !== 'undefined' && data instanceof FormData;
    const res = await apiClient.post(
      '/expenses/providers',
      data,
      isForm ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined
    );
    return res.data.provider;
  },
  updateServiceProvider: async (id: string, data: FormData | Record<string, any>) => {
    const isForm = typeof FormData !== 'undefined' && data instanceof FormData;
    const res = await apiClient.put(
      `/expenses/providers/${id}`,
      data,
      isForm ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined
    );
    return res.data.provider;
  },
  deactivateServiceProvider: async (id: string) => {
    const res = await apiClient.delete(`/expenses/providers/${id}`);
    return res.data;
  },
  payServiceProvider: async (providerId: string, data: FormData | Record<string, any>) => {
    const isForm = typeof FormData !== 'undefined' && data instanceof FormData;
    const res = await apiClient.post(
      `/expenses/providers/${providerId}/pay`,
      data,
      isForm ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined
    );
    return res.data;
  },
  initiateServiceProviderUpi: async (
    providerId: string,
    data: {
      expenseId?: string;
      totalBillAmount?: number;
      amount: number;
      title?: string;
      billingPeriod?: string;
      notes?: string;
    }
  ) => {
    const res = await apiClient.post(`/expenses/providers/${providerId}/upi-intent`, data);
    return res.data;
  },
  // Expense Notification Settings & Reminder Logs
  getExpenseSettings: async (params?: { propertyId?: string; month?: string; includeLogs?: boolean }) => {
    const res = await apiClient.get('/expenses/settings', { params });
    return res.data;
  },
  updateExpenseSettings: async (data: Record<string, any>) => {
    const res = await apiClient.put('/expenses/settings', data);
    return res.data.settings;
  },
};



