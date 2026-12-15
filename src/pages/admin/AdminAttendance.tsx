import React, { useEffect, useMemo, useState } from 'react';
import {
  IonAlert,
  IonBadge,
  IonButton,
  IonButtons,
  IonCheckbox,
  IonContent,
  IonHeader,
  IonIcon,
  IonLoading,
  IonModal,
  IonPage,
  IonTitle,
  IonToast,
  IonToolbar,
} from '@ionic/react';
import {
  alertCircleOutline,
  arrowBackOutline,
  checkmarkCircleOutline,
  closeCircleOutline,
  closeOutline,
  downloadOutline,
  lockClosedOutline,
  moonOutline,
  refreshOutline,
  timeOutline,
} from 'ionicons/icons';
import { useHistory } from 'react-router-dom';
import { attendanceService, propertyService } from '../../services';
import { useAuth } from '../../context/AuthContext';
import './AdminAttendance.css';

type AttendanceStatus = 'Present' | 'Absent' | 'On Leave' | 'Late Return' | 'Not Marked';

const getTodayLocalStr = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const getNowDateTimeLocal = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${day}T${hh}:${mm}`;
};

const statusClassSuffix = (status: string) => status.replace(/\s+/g, '');

const AdminAttendance: React.FC = () => {
  const history = useHistory();
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState<'mark' | 'reports' | 'corrections' | 'settings'>('mark');
  const [properties, setProperties] = useState<any[]>([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>(user?.propertyId || '');
  const [attendanceDate, setAttendanceDate] = useState<string>(getTodayLocalStr);
  const [floorFilter, setFloorFilter] = useState<string>('all');
  const [roomFilter, setRoomFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const [sessionData, setSessionData] = useState<any>(null);
  const [selectedTenantIds, setSelectedTenantIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ msg: string; color?: 'success' | 'danger' | 'warning' | 'dark' } | null>(null);

  // Absent confirmation dialog
  const [absentModalTenant, setAbsentModalTenant] = useState<any>(null);
  const [absentRemark, setAbsentRemark] = useState('');
  const [absentIsCorrection, setAbsentIsCorrection] = useState(false);

  // On Leave modal
  const [leaveModalTenant, setLeaveModalTenant] = useState<any>(null);
  const [leaveForm, setLeaveForm] = useState({
    reason: '',
    startDate: getTodayLocalStr(),
    expectedReturnDate: getTodayLocalStr(),
    approvalStatus: 'Approved' as 'Approved' | 'Pending' | 'Rejected',
    isCorrection: false,
  });

  // Late Return modal
  const [lateModalTenant, setLateModalTenant] = useState<any>(null);
  const [lateForm, setLateForm] = useState({
    returnedAt: getNowDateTimeLocal(),
    remarks: '',
    isCorrection: false,
  });

  // Correction status modal for Present/Other finalized updates
  const [correctModalTenant, setCorrectModalTenant] = useState<any>(null);
  const [correctNewStatus, setCorrectNewStatus] = useState<AttendanceStatus>('Present');
  const [correctReason, setCorrectReason] = useState('');

  // Bulk confirmation alert
  const [bulkConfirm, setBulkConfirm] = useState<{ status: 'Present' | 'Absent' } | null>(null);

  // Finalize confirmation modal
  const [finalizeModalOpen, setFinalizeModalOpen] = useState(false);
  const [allowUnmarkedException, setAllowUnmarkedException] = useState(false);
  const [finalizationNotes, setFinalizationNotes] = useState('');

  // Reports & notification logs state
  const [reportType, setReportType] = useState<string>('daily');
  const [reportMonth, setReportMonth] = useState<string>(getTodayLocalStr().slice(0, 7));
  const [reportData, setReportData] = useState<any>(null);

  // Corrections queue
  const [correctionRequests, setCorrectionRequests] = useState<any[]>([]);
  const [reviewTarget, setReviewTarget] = useState<{ req: any; action: 'approve' | 'reject' } | null>(null);
  const [reviewRemarks, setReviewRemarks] = useState('');

  // Settings form
  const [settingsForm, setSettingsForm] = useState({
    enabled: true,
    openingTime: '21:00',
    deadlineTime: '22:30',
    timezone: 'Asia/Kolkata',
    reminderEnabled: false,
    reminderBeforeMinutes: 30,
    parentNotificationsEnabled: true,
    notificationChannel: 'SMS' as 'SMS' | 'WHATSAPP' | 'BOTH',
    autoFinalizeEnabled: false,
  });

  const canModifySettings = useMemo(() => {
    if (user?.role === 'admin') return true;
    const perms = user?.permissions || [];
    return perms.includes('attendance:settings') || perms.includes('attendance:manage');
  }, [user]);

  const canCorrectFinalized = useMemo(() => {
    if (user?.role === 'admin') return true;
    const perms = user?.permissions || [];
    return perms.includes('attendance:correct') || perms.includes('attendance:manage');
  }, [user]);

  useEffect(() => {
    propertyService
      .getAll()
      .then((list: any[]) => {
        setProperties(list || []);
        if (!selectedPropertyId && list?.length) {
          const initial = list.find((p) => p._id === user?.propertyId) || list[0];
          setSelectedPropertyId(initial._id);
        }
      })
      .catch((err) => {
        console.error(err);
      });
  }, []);

  const loadSession = async (propId = selectedPropertyId) => {
    if (!propId) return;
    setLoading(true);
    try {
      const data = await attendanceService.getSession({
        propertyId: propId,
        date: attendanceDate,
        floor: floorFilter,
        roomId: roomFilter,
        status: statusFilter,
      });
      setSessionData(data);
      if (data?.settings) {
        setSettingsForm({
          enabled: Boolean(data.settings.enabled),
          openingTime: data.settings.openingTime || '21:00',
          deadlineTime: data.settings.deadlineTime || '22:30',
          timezone: data.settings.timezone || 'Asia/Kolkata',
          reminderEnabled: Boolean(data.settings.reminderEnabled),
          reminderBeforeMinutes: Number(data.settings.reminderBeforeMinutes || 30),
          parentNotificationsEnabled: Boolean(data.settings.parentNotificationsEnabled),
          notificationChannel: data.settings.notificationChannel || 'SMS',
          autoFinalizeEnabled: Boolean(data.settings.autoFinalizeEnabled),
        });
      }
      setSelectedTenantIds([]);
    } catch (err: any) {
      setToast({
        msg: err?.response?.data?.error || 'Failed to load night attendance session.',
        color: 'danger',
      });
    } finally {
      setLoading(false);
    }
  };

  const loadReports = async () => {
    if (!selectedPropertyId) return;
    setLoading(true);
    try {
      const res = await attendanceService.getReport({
        reportType,
        propertyId: selectedPropertyId,
        date: reportType === 'daily' ? attendanceDate : undefined,
        month: reportType !== 'daily' ? reportMonth : undefined,
      });
      setReportData(res);
    } catch (err: any) {
      setToast({
        msg: err?.response?.data?.error || 'Failed to load attendance report.',
        color: 'danger',
      });
    } finally {
      setLoading(false);
    }
  };

  const loadCorrections = async () => {
    if (!selectedPropertyId) return;
    setLoading(true);
    try {
      const reqs = await attendanceService.getCorrectionRequests({ propertyId: selectedPropertyId });
      setCorrectionRequests(reqs || []);
    } catch (err: any) {
      setToast({
        msg: err?.response?.data?.error || 'Failed to load correction requests.',
        color: 'danger',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!selectedPropertyId) return;
    if (activeTab === 'mark' || activeTab === 'settings') {
      void loadSession(selectedPropertyId);
    } else if (activeTab === 'reports') {
      void loadReports();
    } else if (activeTab === 'corrections') {
      void loadCorrections();
    }
  }, [selectedPropertyId, attendanceDate, floorFilter, roomFilter, statusFilter, activeTab, reportType, reportMonth]);

  const handleMarkPresent = async (row: any) => {
    setLoading(true);
    try {
      await attendanceService.markAttendance({
        tenantId: row.tenantId,
        propertyId: selectedPropertyId,
        attendanceDate,
        status: 'Present',
      });
      setToast({ msg: `${row.fullName} marked Present.`, color: 'success' });
      await loadSession();
    } catch (err: any) {
      setToast({ msg: err?.response?.data?.error || 'Failed to mark Present.', color: 'danger' });
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmAbsent = async () => {
    if (!absentModalTenant) return;
    setLoading(true);
    try {
      const res = await attendanceService.markAttendance({
        tenantId: absentModalTenant.tenantId,
        propertyId: selectedPropertyId,
        attendanceDate,
        status: 'Absent',
        remarks: absentRemark.trim(),
        isCorrection: absentIsCorrection,
      });
      setAbsentModalTenant(null);
      setAbsentRemark('');
      const extraWarn = res?.notificationResult?.warning ? ` (${res.notificationResult.warning})` : '';
      setToast({
        msg: `${absentModalTenant.fullName} marked Absent.${extraWarn}`,
        color: res?.notificationResult?.warning ? 'warning' : 'success',
      });
      await loadSession();
    } catch (err: any) {
      setToast({ msg: err?.response?.data?.error || 'Failed to mark Absent.', color: 'danger' });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveModalTenant) return;
    if (!leaveForm.reason.trim()) {
      setToast({ msg: 'Please enter the leave reason.', color: 'warning' });
      return;
    }
    setLoading(true);
    try {
      await attendanceService.markAttendance({
        tenantId: leaveModalTenant.tenantId,
        propertyId: selectedPropertyId,
        attendanceDate,
        status: 'On Leave',
        remarks: leaveForm.reason.trim(),
        isCorrection: leaveForm.isCorrection,
        leaveDetails: {
          reason: leaveForm.reason.trim(),
          startDate: leaveForm.startDate,
          expectedReturnDate: leaveForm.expectedReturnDate,
          approvalStatus: leaveForm.approvalStatus,
        },
      });
      setLeaveModalTenant(null);
      setToast({ msg: `${leaveModalTenant.fullName} marked On Leave.`, color: 'success' });
      await loadSession();
    } catch (err: any) {
      setToast({ msg: err?.response?.data?.error || 'Failed to save leave.', color: 'danger' });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitLateReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lateModalTenant) return;
    if (!lateForm.returnedAt.trim()) {
      setToast({ msg: 'Return date & time is required.', color: 'warning' });
      return;
    }
    setLoading(true);
    try {
      await attendanceService.markAttendance({
        tenantId: lateModalTenant.tenantId,
        propertyId: selectedPropertyId,
        attendanceDate,
        status: 'Late Return',
        remarks: lateForm.remarks.trim(),
        isCorrection: lateForm.isCorrection,
        lateReturnDetails: {
          returnedAt: lateForm.returnedAt,
          remarks: lateForm.remarks.trim(),
        },
      });
      setLateModalTenant(null);
      setToast({ msg: `${lateModalTenant.fullName} marked Late Return.`, color: 'success' });
      await loadSession();
    } catch (err: any) {
      setToast({ msg: err?.response?.data?.error || 'Failed to save late return.', color: 'danger' });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitAuthorizedCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!correctModalTenant) return;
    setLoading(true);
    try {
      const res = await attendanceService.markAttendance({
        tenantId: correctModalTenant.tenantId,
        propertyId: selectedPropertyId,
        attendanceDate,
        status: correctNewStatus,
        remarks: correctReason.trim(),
        isCorrection: true,
      });
      setCorrectModalTenant(null);
      setCorrectReason('');
      const notifMsg =
        res?.notificationResult?.overallStatus === 'CORRECTION_SENT'
          ? ' Parent correction alert sent.'
          : res?.notificationResult?.warning
          ? ` (${res.notificationResult.warning})`
          : '';
      setToast({
        msg: `Attendance corrected to ${correctNewStatus}.${notifMsg}`,
        color: 'success',
      });
      await loadSession();
    } catch (err: any) {
      setToast({ msg: err?.response?.data?.error || 'Correction failed.', color: 'danger' });
    } finally {
      setLoading(false);
    }
  };

  const handleBulkSubmit = async () => {
    if (!bulkConfirm) return;
    setLoading(true);
    try {
      const res = await attendanceService.bulkMarkAttendance({
        propertyId: selectedPropertyId,
        attendanceDate,
        tenantIds: selectedTenantIds,
        status: bulkConfirm.status,
        confirmed: true,
      });
      setBulkConfirm(null);
      setToast({
        msg: `Marked ${res.updatedCount} tenant(s) as ${bulkConfirm.status}.`,
        color: 'success',
      });
      await loadSession();
    } catch (err: any) {
      setToast({ msg: err?.response?.data?.error || 'Bulk update failed.', color: 'danger' });
    } finally {
      setLoading(false);
    }
  };

  const handleFinalizeSession = async () => {
    setLoading(true);
    try {
      const res = await attendanceService.finalizeSession({
        propertyId: selectedPropertyId,
        attendanceDate,
        allowUnmarkedException,
        finalizationNotes: finalizationNotes.trim(),
      });
      setFinalizeModalOpen(false);
      setAllowUnmarkedException(false);
      setFinalizationNotes('');
      const ns = res?.notificationSummary;
      const warnSuffix =
        ns?.warnings?.length > 0 ? ` Warnings: ${ns.warnings.join(' | ')}` : '';
      setToast({
        msg: `Attendance finalized! Absent alerts sent: ${ns?.sentCount ?? 0}, skipped: ${ns?.skippedCount ?? 0}, failed: ${ns?.failedCount ?? 0}.${warnSuffix}`,
        color: ns?.failedCount > 0 || ns?.warnings?.length > 0 ? 'warning' : 'success',
      });
      await loadSession();
    } catch (err: any) {
      setToast({
        msg: err?.response?.data?.error || 'Could not finalize attendance.',
        color: 'danger',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await attendanceService.saveSettings({
        propertyId: selectedPropertyId,
        ...settingsForm,
      });
      setToast({ msg: 'PG night attendance schedule & notification settings saved.', color: 'success' });
      await loadSession();
    } catch (err: any) {
      setToast({ msg: err?.response?.data?.error || 'Failed to save settings.', color: 'danger' });
    } finally {
      setLoading(false);
    }
  };

  const handleReviewCorrection = async () => {
    if (!reviewTarget) return;
    setLoading(true);
    try {
      await attendanceService.reviewCorrectionRequest({
        requestId: reviewTarget.req._id,
        action: reviewTarget.action,
        reviewRemarks: reviewRemarks.trim(),
      });
      setReviewTarget(null);
      setReviewRemarks('');
      setToast({
        msg: `Correction request ${reviewTarget.action === 'approve' ? 'approved' : 'rejected'}.`,
        color: 'success',
      });
      await loadCorrections();
    } catch (err: any) {
      setToast({ msg: err?.response?.data?.error || 'Failed to review correction.', color: 'danger' });
    } finally {
      setLoading(false);
    }
  };

  const handleRetryNotification = async (logId: string) => {
    setLoading(true);
    try {
      const res = await attendanceService.retryNotification(logId);
      setToast({
        msg:
          res.log?.deliveryStatus === 'SENT'
            ? 'Parent notification delivered on retry!'
            : `Retry result: ${res.log?.deliveryStatus} (${res.log?.failureReason || 'Check provider config'})`,
        color: res.log?.deliveryStatus === 'SENT' ? 'success' : 'warning',
      });
      await loadReports();
    } catch (err: any) {
      setToast({ msg: err?.response?.data?.error || 'Retry failed.', color: 'danger' });
    } finally {
      setLoading(false);
    }
  };

  const records = sessionData?.records || [];
  const summary = sessionData?.summary || {
    totalActiveTenants: 0,
    present: 0,
    absent: 0,
    onLeave: 0,
    lateReturn: 0,
    notMarked: 0,
  };
  const isFinalized = Boolean(sessionData?.session?.finalized);

  const toggleSelectTenant = (tid: string) => {
    setSelectedTenantIds((prev) =>
      prev.includes(tid) ? prev.filter((id) => id !== tid) : [...prev, tid]
    );
  };

  const toggleSelectAllVisible = () => {
    const visibleIds = records.map((r: any) => r.tenantId);
    if (selectedTenantIds.length === visibleIds.length && visibleIds.length > 0) {
      setSelectedTenantIds([]);
    } else {
      setSelectedTenantIds(visibleIds);
    }
  };

  return (
    <IonPage className="admin-attendance">
      <IonHeader>
        <IonToolbar className="att-toolbar">
          <IonButtons slot="start">
            <IonButton fill="clear" onClick={() => history.push('/admin/dashboard')}>
              <IonIcon icon={arrowBackOutline} slot="icon-only" />
            </IonButton>
          </IonButtons>
          <IonTitle style={{ fontWeight: 800 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <IonIcon icon={moonOutline} style={{ color: '#f2c982' }} />
              Operations • Night Attendance
            </span>
          </IonTitle>
          <IonButtons slot="end">
            <IonButton fill="clear" onClick={() => loadSession()}>
              <IonIcon icon={refreshOutline} slot="icon-only" />
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      <IonContent className="att-content">
        <IonLoading isOpen={loading} message="Syncing attendance..." />
        <main className="att-main">
          <div className="att-tab-strip" role="tablist" aria-label="Night Attendance Sections">
            {(
              [
                { id: 'mark', label: 'Attendance' },
                { id: 'reports', label: 'Reports' },
                { id: 'corrections', label: 'Corrections' },
                { id: 'settings', label: 'Settings' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={activeTab === t.id}
                className={`att-tab-btn ${activeTab === t.id ? 'is-active' : ''}`}
                onClick={() => setActiveTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Property + Filter Bar */}
          <div className="att-card">
            <div className="att-filter-grid">
              <div className="att-field att-field-full">
                <label>PG / Property</label>
                <select
                  value={selectedPropertyId}
                  onChange={(e) => {
                    setSelectedPropertyId(e.target.value);
                    setFloorFilter('all');
                    setRoomFilter('all');
                  }}
                >
                  {properties.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              {activeTab === 'mark' && (
                <>
                  <div className="att-field">
                    <label>Attendance Date</label>
                    <input
                      type="date"
                      value={attendanceDate}
                      onChange={(e) => setAttendanceDate(e.target.value)}
                    />
                  </div>
                  <div className="att-field">
                    <label>Status</label>
                    <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                      <option value="all">All Statuses</option>
                      <option value="Not Marked">Not Marked</option>
                      <option value="Present">Present</option>
                      <option value="Absent">Absent</option>
                      <option value="On Leave">On Leave</option>
                      <option value="Late Return">Late Return</option>
                    </select>
                  </div>
                  <div className="att-field">
                    <label>Floor</label>
                    <select value={floorFilter} onChange={(e) => setFloorFilter(e.target.value)}>
                      <option value="all">All Floors</option>
                      {(sessionData?.filtersMeta?.floors || []).map((f: number) => (
                        <option key={f} value={String(f)}>
                          Floor {f}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="att-field">
                    <label>Room</label>
                    <select value={roomFilter} onChange={(e) => setRoomFilter(e.target.value)}>
                      <option value="all">All Rooms</option>
                      {(sessionData?.filtersMeta?.rooms || []).map((rm: any) => (
                        <option key={rm._id} value={rm._id}>
                          Room {rm.roomNumber}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}
            </div>
          </div>

          {activeTab === 'mark' && (
            <>
              {/* Summary Cards */}
              <div className="att-summary-grid">
                <div className="att-stat-card is-total">
                  <span className="att-stat-label">Active Tenants</span>
                  <strong className="att-stat-value">{summary.totalActiveTenants}</strong>
                </div>
                <div className="att-stat-card is-present">
                  <span className="att-stat-label">Present</span>
                  <strong className="att-stat-value" style={{ color: '#15803d' }}>{summary.present}</strong>
                </div>
                <div className="att-stat-card is-absent">
                  <span className="att-stat-label">Absent</span>
                  <strong className="att-stat-value" style={{ color: '#b91c1c' }}>{summary.absent}</strong>
                </div>
                <div className="att-stat-card is-leave">
                  <span className="att-stat-label">On Leave</span>
                  <strong className="att-stat-value" style={{ color: '#b45309' }}>{summary.onLeave}</strong>
                </div>
                <div className="att-stat-card is-unmarked">
                  <span className="att-stat-label">Not Marked</span>
                  <strong className="att-stat-value" style={{ color: '#475569' }}>{summary.notMarked}</strong>
                </div>
              </div>

              {/* Session Header + Finalize Banner */}
              <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: 800, color: '#1e293b' }}>
                      {sessionData?.property?.name || 'PG Property'} • {attendanceDate}
                    </div>
                    <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                      Schedule: {sessionData?.settings?.openingTime || '21:00'} – {sessionData?.settings?.deadlineTime || '22:30'} ({sessionData?.settings?.timezone || 'Asia/Kolkata'})
                      {sessionData?.session?.deadlinePassed && !isFinalized && (
                        <IonBadge color="warning" style={{ marginLeft: '8px' }}>Deadline Passed</IonBadge>
                      )}
                    </div>
                  </div>
                  {isFinalized ? (
                    <IonBadge color="success" style={{ padding: '7px 12px', fontSize: '12px' }}>
                      <IonIcon icon={lockClosedOutline} style={{ marginRight: '5px', verticalAlign: 'middle' }} />
                      Finalized by {sessionData?.session?.finalizedByName || 'Owner'}
                    </IonBadge>
                  ) : (
                    <IonButton
                      size="small"
                      style={{ '--background': '#326d75', '--border-radius': '10px', fontWeight: 700 }}
                      onClick={() => setFinalizeModalOpen(true)}
                    >
                      <IonIcon icon={checkmarkCircleOutline} slot="start" />
                      Finalize Attendance
                    </IonButton>
                  )}
                </div>

                {sessionData?.unverifiedAbsentWarnings?.length > 0 && (
                  <div
                    style={{
                      background: '#fffbeb',
                      border: '1px solid #fcd34d',
                      borderRadius: '10px',
                      padding: '10px 12px',
                      fontSize: '12px',
                      color: '#92400e',
                    }}
                  >
                    <strong>Unverified / No-Consent Emergency Contact Warning:</strong>{' '}
                    {sessionData.unverifiedAbsentWarnings
                      .map((w: any) => `${w.fullName} (${w.reason})`)
                      .join(', ')}
                    . Parent alerts will be logged as not sent until verified & consented in Resident Profile.
                  </div>
                )}

                {!isFinalized && records.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', paddingTop: '6px', borderTop: '1px solid #edf1ee' }}>
                    <button type="button" className="att-pill-btn" onClick={toggleSelectAllVisible}>
                      {selectedTenantIds.length === records.length ? 'Unselect All' : `Select All (${records.length})`}
                    </button>
                    {selectedTenantIds.length > 0 && (
                      <>
                        <button
                          type="button"
                          className="att-pill-btn is-present"
                          onClick={() => setBulkConfirm({ status: 'Present' })}
                        >
                          Bulk Mark Present ({selectedTenantIds.length})
                        </button>
                        <button
                          type="button"
                          className="att-pill-btn is-absent"
                          onClick={() => setBulkConfirm({ status: 'Absent' })}
                        >
                          Bulk Mark Absent ({selectedTenantIds.length})
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Tenant List */}
              {records.length === 0 ? (
                <div className="att-card" style={{ textAlign: 'center', color: '#64748b', padding: '28px 16px' }}>
                  No tenants match the selected PG / filters.
                </div>
              ) : (
                records.map((row: any) => {
                  const initials = String(row.fullName || 'R')
                    .split(' ')
                    .map((n: string) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase();
                  const cardTone =
                    row.status === 'Present'
                      ? 'is-present'
                      : row.status === 'Absent'
                      ? 'is-absent'
                      : row.status === 'Not Marked'
                      ? 'is-not-marked'
                      : '';
                  return (
                    <div key={row.tenantId} className={`att-tenant-card ${cardTone}`}>
                      <div className="att-tenant-head">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                          {!isFinalized && (
                            <IonCheckbox
                              checked={selectedTenantIds.includes(row.tenantId)}
                              onIonChange={() => toggleSelectTenant(row.tenantId)}
                            />
                          )}
                          <div className="att-avatar">
                            {row.profileImage ? <img src={row.profileImage} alt={row.fullName} /> : initials}
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: '15px', fontWeight: 800, color: '#1e293b' }}>
                              {row.fullName}
                            </div>
                            <div style={{ fontSize: '12px', color: '#64748b' }}>
                              Room {row.roomNumber} • Bed {row.bedNumber} • {row.phone}
                            </div>
                            <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                              Parent Contact: {row.emergencyContactMasked}{' '}
                              {row.emergencyContactVerified && row.attendanceNotificationConsent ? (
                                <span style={{ color: '#15803d', fontWeight: 700 }}>• Verified & Consented</span>
                              ) : (
                                <span style={{ color: '#b45309', fontWeight: 700 }}>
                                  • {!row.emergencyContactVerified ? 'Unverified' : 'No Consent'}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div style={{ textAlign: 'right', flexShrink: 0 }}>
                          <span className={`att-status-badge att-status-${statusClassSuffix(row.status)}`}>
                            {row.status}
                          </span>
                          {row.markedAt && (
                            <div style={{ fontSize: '10.5px', color: '#64748b', marginTop: '4px' }}>
                              {row.markedByName} • {new Date(row.markedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                            </div>
                          )}
                          {row.parentNotificationStatus && row.parentNotificationStatus !== 'NOT_REQUIRED' && (
                            <div style={{ fontSize: '10px', fontWeight: 700, color: row.parentNotificationStatus === 'FAILED' ? '#b91c1c' : '#326d75', marginTop: '2px' }}>
                              Alert: {row.parentNotificationStatus}
                            </div>
                          )}
                        </div>
                      </div>

                      {row.remarks && (
                        <div style={{ fontSize: '12px', color: '#475569', background: '#f8fafc', padding: '6px 10px', borderRadius: '8px', marginTop: '8px' }}>
                          Remark: {row.remarks}
                        </div>
                      )}

                      {!isFinalized ? (
                        <div className="att-actions-row">
                          <button
                            type="button"
                            className="att-pill-btn is-present"
                            onClick={() => handleMarkPresent(row)}
                          >
                            <IonIcon icon={checkmarkCircleOutline} /> Present
                          </button>
                          <button
                            type="button"
                            className="att-pill-btn is-absent"
                            onClick={() => {
                              setAbsentIsCorrection(false);
                              setAbsentRemark(row.remarks || '');
                              setAbsentModalTenant(row);
                            }}
                          >
                            <IonIcon icon={closeCircleOutline} /> Absent
                          </button>
                          <button
                            type="button"
                            className="att-pill-btn is-leave"
                            onClick={() => {
                              setLeaveForm({
                                reason: row.leaveDetails?.reason || '',
                                startDate: row.leaveDetails?.startDate || attendanceDate,
                                expectedReturnDate: row.leaveDetails?.expectedReturnDate || attendanceDate,
                                approvalStatus: row.leaveDetails?.approvalStatus || 'Approved',
                                isCorrection: false,
                              });
                              setLeaveModalTenant(row);
                            }}
                          >
                            On Leave
                          </button>
                          <button
                            type="button"
                            className="att-pill-btn is-late"
                            onClick={() => {
                              setLateForm({
                                returnedAt: row.lateReturnDetails?.returnedAt || getNowDateTimeLocal(),
                                remarks: row.lateReturnDetails?.remarks || '',
                                isCorrection: false,
                              });
                              setLateModalTenant(row);
                            }}
                          >
                            <IonIcon icon={timeOutline} /> Late Return
                          </button>
                        </div>
                      ) : (
                        canCorrectFinalized && (
                          <div className="att-actions-row">
                            <button
                              type="button"
                              className="att-pill-btn is-late"
                              onClick={() => {
                                setCorrectModalTenant(row);
                                setCorrectNewStatus(row.status === 'Absent' ? 'Present' : row.status);
                                setCorrectReason('');
                              }}
                            >
                              Correct Finalized Record
                            </button>
                          </div>
                        )
                      )}
                    </div>
                  );
                })
              )}
            </>
          )}

          {activeTab === 'reports' && (
            <>
              <div className="att-card">
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'flex-end' }}>
                  <div className="att-field" style={{ flex: '1 1 180px' }}>
                    <label>Report View</label>
                    <select value={reportType} onChange={(e) => setReportType(e.target.value)}>
                      <option value="daily">Daily Attendance Report</option>
                      <option value="monthly">Monthly Attendance Report</option>
                      <option value="property">Property-wise Summary</option>
                      <option value="tenant">Tenant-wise Attendance</option>
                      <option value="absent">Absent History</option>
                      <option value="leave">Approved Leave History</option>
                      <option value="late-return">Late Return History</option>
                      <option value="notifications">Parent Notification Delivery Logs</option>
                    </select>
                  </div>
                  <div className="att-field" style={{ flex: '1 1 150px' }}>
                    <label>{reportType === 'daily' ? 'Date' : 'Month'}</label>
                    {reportType === 'daily' ? (
                      <input type="date" value={attendanceDate} onChange={(e) => setAttendanceDate(e.target.value)} />
                    ) : (
                      <input type="month" value={reportMonth} onChange={(e) => setReportMonth(e.target.value)} />
                    )}
                  </div>
                  <IonButton
                    size="small"
                    style={{ '--background': '#326d75', height: '38px', fontWeight: 700 }}
                    onClick={() =>
                      attendanceService.downloadReportExcel({
                        reportType,
                        propertyId: selectedPropertyId,
                        date: reportType === 'daily' ? attendanceDate : undefined,
                        month: reportType !== 'daily' ? reportMonth : undefined,
                      })
                    }
                  >
                    <IonIcon icon={downloadOutline} slot="start" /> Export Excel
                  </IonButton>
                </div>
              </div>

              {reportType === 'notifications' ? (
                <div className="att-card">
                  <h3 style={{ margin: '0 0 12px', fontSize: '15px', fontWeight: 800 }}>
                    Parent Notification Delivery History
                  </h3>
                  {(reportData?.logs || []).length === 0 ? (
                    <div style={{ color: '#64748b', fontSize: '13px' }}>No notification logs found for this period.</div>
                  ) : (
                    (reportData?.logs || []).map((log: any) => (
                      <div key={log._id} style={{ padding: '10px 0', borderBottom: '1px solid #edf1ee', display: 'flex', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
                        <div>
                          <strong style={{ fontSize: '14px' }}>{log.tenantId?.fullName || 'Resident'}</strong>{' '}
                          <span style={{ fontSize: '12px', color: '#64748b' }}>
                            • {log.attendanceDate} • {log.channel} ({log.notificationType})
                          </span>
                          <div style={{ fontSize: '12px', color: '#475569' }}>
                            To: {log.emergencyContactMasked} {log.providerMessageId ? `• Msg ID: ${log.providerMessageId}` : ''}
                          </div>
                          {log.failureReason && (
                            <div style={{ fontSize: '11.5px', color: '#b91c1c', marginTop: '2px' }}>
                              Reason: {log.failureReason}
                            </div>
                          )}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <IonBadge color={log.deliveryStatus === 'SENT' || log.deliveryStatus === 'DELIVERED' ? 'success' : log.deliveryStatus === 'FAILED' ? 'danger' : 'warning'}>
                            {log.deliveryStatus}
                          </IonBadge>
                          {(log.deliveryStatus === 'FAILED' || log.deliveryStatus === 'NOT_SENT') && (
                            <IonButton size="small" fill="outline" onClick={() => handleRetryNotification(log._id)}>
                              Retry
                            </IonButton>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              ) : (
                <div className="att-card">
                  <h3 style={{ margin: '0 0 12px', fontSize: '15px', fontWeight: 800 }}>
                    {reportType === 'property' ? 'Property-wise Summary' : reportType === 'tenant' ? 'Tenant-wise Attendance' : 'Attendance Records'}
                  </h3>
                  {reportType === 'property' ? (
                    (reportData?.propertySummary || []).map((ps: any) => (
                      <div key={ps.propertyId} style={{ padding: '10px 0', borderBottom: '1px solid #edf1ee' }}>
                        <strong>{ps.propertyName}</strong>
                        <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
                          Total: {ps.total} • Present: {ps.present} • Absent: {ps.absent} • On Leave: {ps.onLeave} • Late: {ps.lateReturn} • Not Marked: {ps.notMarked}
                        </div>
                      </div>
                    ))
                  ) : reportType === 'tenant' ? (
                    (reportData?.tenantSummary || []).map((ts: any) => (
                      <div key={ts.tenantId} style={{ padding: '10px 0', borderBottom: '1px solid #edf1ee' }}>
                        <strong>{ts.tenantName}</strong> (Room {ts.roomNumber})
                        <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
                          Present: {ts.present} • Absent: {ts.absent} • On Leave: {ts.onLeave} • Late: {ts.lateReturn} • Not Marked: {ts.notMarked}
                        </div>
                      </div>
                    ))
                  ) : (
                    (reportData?.records || []).length === 0 ? (
                      <div style={{ color: '#64748b', fontSize: '13px' }}>No attendance records found for this filter.</div>
                    ) : (
                      (reportData?.records || []).map((r: any) => (
                        <div key={r._id} style={{ padding: '10px 0', borderBottom: '1px solid #edf1ee', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                          <div>
                            <strong>{r.tenantId?.fullName || 'Resident'}</strong>{' '}
                            <span style={{ fontSize: '12px', color: '#64748b' }}>• {r.attendanceDate} • Room {r.roomId?.roomNumber || '-'}</span>
                            {r.remarks && <div style={{ fontSize: '12px', color: '#475569' }}>{r.remarks}</div>}
                          </div>
                          <span className={`att-status-badge att-status-${statusClassSuffix(r.status)}`}>{r.status}</span>
                        </div>
                      ))
                    )
                  )}
                </div>
              )}
            </>
          )}

          {activeTab === 'corrections' && (
            <div className="att-card">
              <h3 style={{ margin: '0 0 12px', fontSize: '15px', fontWeight: 800 }}>
                Tenant Attendance Correction Requests
              </h3>
              {correctionRequests.length === 0 ? (
                <div style={{ color: '#64748b', fontSize: '13px' }}>No correction requests submitted for this PG.</div>
              ) : (
                correctionRequests.map((req: any) => (
                  <div key={req._id} style={{ padding: '12px 0', borderBottom: '1px solid #edf1ee' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                      <strong>{req.tenantId?.fullName || 'Tenant'} • {req.attendanceDate}</strong>
                      <IonBadge color={req.status === 'Approved' ? 'success' : req.status === 'Rejected' ? 'danger' : 'warning'}>
                        {req.status}
                      </IonBadge>
                    </div>
                    <div style={{ fontSize: '12.5px', color: '#475569', marginTop: '4px' }}>
                      Marked: <strong>{req.currentStatus}</strong> → Requested: <strong>{req.requestedStatus}</strong>
                    </div>
                    <div style={{ fontSize: '12.5px', color: '#303b3c', marginTop: '4px' }}>Reason: {req.reason}</div>
                    {req.status === 'Pending' && canCorrectFinalized && (
                      <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                        <IonButton
                          size="small"
                          style={{ '--background': '#16a34a' }}
                          onClick={() => {
                            setReviewTarget({ req, action: 'approve' });
                            setReviewRemarks('');
                          }}
                        >
                          Approve
                        </IonButton>
                        <IonButton
                          size="small"
                          color="danger"
                          fill="outline"
                          onClick={() => {
                            setReviewTarget({ req, action: 'reject' });
                            setReviewRemarks('');
                          }}
                        >
                          Reject
                        </IonButton>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'settings' && (
            <form className="att-card" onSubmit={handleSaveSettings}>
              <h3 style={{ margin: '0 0 12px', fontSize: '16px', fontWeight: 800 }}>
                Night Attendance Schedule & Parent Notification Settings
              </h3>
              {!canModifySettings && (
                <div style={{ background: '#fffbeb', padding: '10px', borderRadius: '10px', fontSize: '12px', color: '#92400e', marginBottom: '12px' }}>
                  Read-only: Only the PG Owner or authorized settings staff can modify schedule settings.
                </div>
              )}
              <div className="att-filter-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
                <div className="att-field">
                  <label>Night Attendance Status</label>
                  <select
                    disabled={!canModifySettings}
                    value={settingsForm.enabled ? 'true' : 'false'}
                    onChange={(e) => setSettingsForm({ ...settingsForm, enabled: e.target.value === 'true' })}
                  >
                    <option value="true">Enabled</option>
                    <option value="false">Disabled</option>
                  </select>
                </div>
                <div className="att-field">
                  <label>Opening Time</label>
                  <input
                    type="time"
                    disabled={!canModifySettings}
                    value={settingsForm.openingTime}
                    onChange={(e) => setSettingsForm({ ...settingsForm, openingTime: e.target.value })}
                  />
                </div>
                <div className="att-field">
                  <label>Deadline Time</label>
                  <input
                    type="time"
                    disabled={!canModifySettings}
                    value={settingsForm.deadlineTime}
                    onChange={(e) => setSettingsForm({ ...settingsForm, deadlineTime: e.target.value })}
                  />
                </div>
                <div className="att-field">
                  <label>Timezone</label>
                  <select
                    disabled={!canModifySettings}
                    value={settingsForm.timezone}
                    onChange={(e) => setSettingsForm({ ...settingsForm, timezone: e.target.value })}
                  >
                    <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                    <option value="UTC">UTC</option>
                  </select>
                </div>
                <div className="att-field">
                  <label>Parent Notifications</label>
                  <select
                    disabled={!canModifySettings}
                    value={settingsForm.parentNotificationsEnabled ? 'true' : 'false'}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, parentNotificationsEnabled: e.target.value === 'true' })
                    }
                  >
                    <option value="true">Enabled (On Finalization)</option>
                    <option value="false">Disabled</option>
                  </select>
                </div>
                <div className="att-field">
                  <label>Notification Channel</label>
                  <select
                    disabled={!canModifySettings}
                    value={settingsForm.notificationChannel}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, notificationChannel: e.target.value as any })
                    }
                  >
                    <option value="SMS">SMS</option>
                    <option value="WHATSAPP">WhatsApp</option>
                    <option value="BOTH">SMS & WhatsApp</option>
                  </select>
                </div>
                <div className="att-field">
                  <label>Automatic Reminder</label>
                  <select
                    disabled={!canModifySettings}
                    value={settingsForm.reminderEnabled ? 'true' : 'false'}
                    onChange={(e) => setSettingsForm({ ...settingsForm, reminderEnabled: e.target.value === 'true' })}
                  >
                    <option value="false">Off</option>
                    <option value="true">On (Before Deadline)</option>
                  </select>
                </div>
                <div className="att-field">
                  <label>Finalization Mode</label>
                  <select
                    disabled={!canModifySettings}
                    value={settingsForm.autoFinalizeEnabled ? 'true' : 'false'}
                    onChange={(e) => setSettingsForm({ ...settingsForm, autoFinalizeEnabled: e.target.value === 'true' })}
                  >
                    <option value="false">Manual Owner/Staff Finalization (Recommended)</option>
                    <option value="true">Automated Flag After Verification</option>
                  </select>
                </div>
              </div>
              {canModifySettings && (
                <div style={{ marginTop: '16px' }}>
                  <IonButton type="submit" expand="block" style={{ '--background': '#326d75', fontWeight: 700 }}>
                    Save PG Schedule Settings
                  </IonButton>
                </div>
              )}
            </form>
          )}
        </main>

        {/* Confirm Mark Absent Modal */}
        <IonModal isOpen={!!absentModalTenant} onDidDismiss={() => setAbsentModalTenant(null)}>
          <IonHeader>
            <IonToolbar color="danger">
              <IonTitle>Confirm Absence</IonTitle>
              <IonButtons slot="end">
                <IonButton onClick={() => setAbsentModalTenant(null)}>
                  <IonIcon icon={closeOutline} />
                </IonButton>
              </IonButtons>
            </IonToolbar>
          </IonHeader>
          <IonContent className="ion-padding">
            <p style={{ fontSize: '14px' }}>
              Confirm marking <strong>{absentModalTenant?.fullName}</strong> as <strong>Absent</strong> for{' '}
              <strong>{attendanceDate}</strong>?
            </p>
            <p style={{ fontSize: '12px', color: '#64748b' }}>
              Parent SMS/WhatsApp alert will ONLY be dispatched after attendance is finalized.
            </p>
            <div className="att-field" style={{ marginTop: '12px' }}>
              <label>Optional Absence Remark</label>
              <textarea
                rows={3}
                value={absentRemark}
                placeholder="e.g. Verified room empty at 10:30 PM"
                onChange={(e) => setAbsentRemark(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
              <IonButton expand="block" fill="outline" style={{ flex: 1 }} onClick={() => setAbsentModalTenant(null)}>
                Cancel
              </IonButton>
              <IonButton expand="block" color="danger" style={{ flex: 1 }} onClick={handleConfirmAbsent}>
                Confirm Absent
              </IonButton>
            </div>
          </IonContent>
        </IonModal>

        {/* Mark On Leave Modal */}
        <IonModal isOpen={!!leaveModalTenant} onDidDismiss={() => setLeaveModalTenant(null)}>
          <IonHeader>
            <IonToolbar className="att-toolbar">
              <IonTitle>Mark On Leave</IonTitle>
              <IonButtons slot="end">
                <IonButton onClick={() => setLeaveModalTenant(null)}>
                  <IonIcon icon={closeOutline} />
                </IonButton>
              </IonButtons>
            </IonToolbar>
          </IonHeader>
          <IonContent className="ion-padding">
            <form onSubmit={handleSubmitLeave} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ fontSize: '14px', fontWeight: 700 }}>Tenant: {leaveModalTenant?.fullName}</div>
              <div className="att-field">
                <label>Leave Reason *</label>
                <textarea
                  rows={2}
                  required
                  value={leaveForm.reason}
                  placeholder="e.g. Visiting hometown with parents"
                  onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })}
                />
              </div>
              <div className="att-field">
                <label>Leave Start Date *</label>
                <input
                  type="date"
                  required
                  value={leaveForm.startDate}
                  onChange={(e) => setLeaveForm({ ...leaveForm, startDate: e.target.value })}
                />
              </div>
              <div className="att-field">
                <label>Expected Return Date *</label>
                <input
                  type="date"
                  required
                  value={leaveForm.expectedReturnDate}
                  onChange={(e) => setLeaveForm({ ...leaveForm, expectedReturnDate: e.target.value })}
                />
              </div>
              <div className="att-field">
                <label>Approval Status</label>
                <select
                  value={leaveForm.approvalStatus}
                  onChange={(e) => setLeaveForm({ ...leaveForm, approvalStatus: e.target.value as any })}
                >
                  <option value="Approved">Approved (by {user?.name || 'Owner'})</option>
                  <option value="Pending">Pending</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>
              <IonButton type="submit" expand="block" style={{ '--background': '#326d75', fontWeight: 700 }}>
                Save Leave Status
              </IonButton>
            </form>
          </IonContent>
        </IonModal>

        {/* Mark Late Return Modal */}
        <IonModal isOpen={!!lateModalTenant} onDidDismiss={() => setLateModalTenant(null)}>
          <IonHeader>
            <IonToolbar className="att-toolbar">
              <IonTitle>Mark Late Return</IonTitle>
              <IonButtons slot="end">
                <IonButton onClick={() => setLateModalTenant(null)}>
                  <IonIcon icon={closeOutline} />
                </IonButton>
              </IonButtons>
            </IonToolbar>
          </IonHeader>
          <IonContent className="ion-padding">
            <form onSubmit={handleSubmitLateReturn} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ fontSize: '14px', fontWeight: 700 }}>Tenant: {lateModalTenant?.fullName}</div>
              <div className="att-field">
                <label>Return Date & Time *</label>
                <input
                  type="datetime-local"
                  required
                  value={lateForm.returnedAt}
                  onChange={(e) => setLateForm({ ...lateForm, returnedAt: e.target.value })}
                />
              </div>
              <div className="att-field">
                <label>Remarks</label>
                <textarea
                  rows={2}
                  value={lateForm.remarks}
                  placeholder="e.g. Returned from office late shift"
                  onChange={(e) => setLateForm({ ...lateForm, remarks: e.target.value })}
                />
              </div>
              <IonButton type="submit" expand="block" style={{ '--background': '#326d75', fontWeight: 700 }}>
                Save Late Return
              </IonButton>
            </form>
          </IonContent>
        </IonModal>

        {/* Authorized Correction Modal */}
        <IonModal isOpen={!!correctModalTenant} onDidDismiss={() => setCorrectModalTenant(null)}>
          <IonHeader>
            <IonToolbar className="att-toolbar">
              <IonTitle>Authorized Attendance Correction</IonTitle>
              <IonButtons slot="end">
                <IonButton onClick={() => setCorrectModalTenant(null)}>
                  <IonIcon icon={closeOutline} />
                </IonButton>
              </IonButtons>
            </IonToolbar>
          </IonHeader>
          <IonContent className="ion-padding">
            <form onSubmit={handleSubmitAuthorizedCorrection} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <p style={{ fontSize: '13px', color: '#475569' }}>
                Correcting finalized record for <strong>{correctModalTenant?.fullName}</strong> (Currently:{' '}
                <strong>{correctModalTenant?.status}</strong>). If an absence alert was already sent and status changes from Absent, a parent correction update will be dispatched.
              </p>
              <div className="att-field">
                <label>Updated Status</label>
                <select value={correctNewStatus} onChange={(e) => setCorrectNewStatus(e.target.value as any)}>
                  <option value="Present">Present</option>
                  <option value="Absent">Absent</option>
                  <option value="Late Return">Late Return</option>
                  <option value="Not Marked">Not Marked</option>
                </select>
              </div>
              <div className="att-field">
                <label>Correction Reason *</label>
                <textarea
                  rows={3}
                  required
                  value={correctReason}
                  placeholder="Explain the verified correction"
                  onChange={(e) => setCorrectReason(e.target.value)}
                />
              </div>
              <IonButton type="submit" expand="block" style={{ '--background': '#326d75', fontWeight: 700 }}>
                Apply Correction & Log Audit
              </IonButton>
            </form>
          </IonContent>
        </IonModal>

        {/* Pre-Finalization Summary Modal */}
        <IonModal isOpen={finalizeModalOpen} onDidDismiss={() => setFinalizeModalOpen(false)}>
          <IonHeader>
            <IonToolbar className="att-toolbar">
              <IonTitle>Finalize Night Attendance</IonTitle>
              <IonButtons slot="end">
                <IonButton onClick={() => setFinalizeModalOpen(false)}>
                  <IonIcon icon={closeOutline} />
                </IonButton>
              </IonButtons>
            </IonToolbar>
          </IonHeader>
          <IonContent className="ion-padding">
            <div style={{ background: '#f8fafc', padding: '14px', borderRadius: '14px', border: '1px solid #e2e8f0', marginBottom: '12px' }}>
              <div style={{ fontWeight: 800, fontSize: '15px', marginBottom: '8px' }}>
                Summary for {attendanceDate}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '13px' }}>
                <div>Total Tenants: <strong>{summary.totalActiveTenants}</strong></div>
                <div>Present: <strong style={{ color: '#15803d' }}>{summary.present}</strong></div>
                <div>Absent: <strong style={{ color: '#b91c1c' }}>{summary.absent}</strong></div>
                <div>On Leave: <strong style={{ color: '#b45309' }}>{summary.onLeave}</strong></div>
                <div>Late Return: <strong>{summary.lateReturn}</strong></div>
                <div>Not Marked: <strong style={{ color: summary.notMarked > 0 ? '#b91c1c' : '#475569' }}>{summary.notMarked}</strong></div>
              </div>
            </div>

            {summary.notMarked > 0 && (
              <div style={{ background: '#fef2f2', border: '1.5px solid #fca5a5', borderRadius: '12px', padding: '12px', marginBottom: '12px', fontSize: '12.5px', color: '#991b1b' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 800, marginBottom: '4px' }}>
                  <IonIcon icon={alertCircleOutline} />
                  {summary.notMarked} Tenant(s) Not Marked
                </div>
                <p style={{ margin: '0 0 8px' }}>
                  Unmarked tenants are never auto-marked Absent. Please mark all tenants first, or confirm an authorized Owner exception below:
                </p>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700 }}>
                  <input
                    type="checkbox"
                    checked={allowUnmarkedException}
                    onChange={(e) => setAllowUnmarkedException(e.target.checked)}
                  />
                  Authorized Exception: Keep unmarked tenants as Not Marked
                </label>
              </div>
            )}

            <div className="att-field" style={{ marginBottom: '16px' }}>
              <label>Finalization Note (Optional)</label>
              <input
                type="text"
                value={finalizationNotes}
                placeholder="e.g. Night verification round completed"
                onChange={(e) => setFinalizationNotes(e.target.value)}
              />
            </div>

            <p style={{ fontSize: '12px', color: '#64748b' }}>
              Finalizing locks this attendance session and dispatches parent notifications ONLY for verified Absent tenants with verified, consented emergency contacts.
            </p>

            <div style={{ display: 'flex', gap: '10px', marginTop: '14px' }}>
              <IonButton expand="block" fill="outline" style={{ flex: 1 }} onClick={() => setFinalizeModalOpen(false)}>
                Cancel
              </IonButton>
              <IonButton
                expand="block"
                disabled={summary.notMarked > 0 && !allowUnmarkedException}
                style={{ flex: 1, '--background': '#326d75', fontWeight: 700 }}
                onClick={handleFinalizeSession}
              >
                Confirm & Finalize
              </IonButton>
            </div>
          </IonContent>
        </IonModal>

        {/* Review Correction Request Modal */}
        <IonModal isOpen={!!reviewTarget} onDidDismiss={() => setReviewTarget(null)}>
          <IonHeader>
            <IonToolbar className="att-toolbar">
              <IonTitle>{reviewTarget?.action === 'approve' ? 'Approve Correction' : 'Reject Correction'}</IonTitle>
              <IonButtons slot="end">
                <IonButton onClick={() => setReviewTarget(null)}>
                  <IonIcon icon={closeOutline} />
                </IonButton>
              </IonButtons>
            </IonToolbar>
          </IonHeader>
          <IonContent className="ion-padding">
            <p style={{ fontSize: '13.5px' }}>
              Request from <strong>{reviewTarget?.req?.tenantId?.fullName}</strong> for{' '}
              <strong>{reviewTarget?.req?.attendanceDate}</strong>: change{' '}
              <strong>{reviewTarget?.req?.currentStatus}</strong> to{' '}
              <strong>{reviewTarget?.req?.requestedStatus}</strong>.
            </p>
            <div className="att-field" style={{ marginTop: '10px' }}>
              <label>Review Remarks</label>
              <textarea
                rows={3}
                value={reviewRemarks}
                placeholder="Optional note for tenant"
                onChange={(e) => setReviewRemarks(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', gap: '10px', marginTop: '14px' }}>
              <IonButton expand="block" fill="outline" style={{ flex: 1 }} onClick={() => setReviewTarget(null)}>
                Cancel
              </IonButton>
              <IonButton
                expand="block"
                color={reviewTarget?.action === 'approve' ? 'success' : 'danger'}
                style={{ flex: 1 }}
                onClick={handleReviewCorrection}
              >
                Confirm
              </IonButton>
            </div>
          </IonContent>
        </IonModal>

        {/* Bulk Mark Confirmation Alert */}
        <IonAlert
          isOpen={!!bulkConfirm}
          onDidDismiss={() => setBulkConfirm(null)}
          header={`Bulk Mark ${bulkConfirm?.status || ''}`}
          message={`Are you sure you want to mark ${selectedTenantIds.length} selected tenant(s) as ${bulkConfirm?.status} for ${attendanceDate}?`}
          buttons={[
            { text: 'Cancel', role: 'cancel' },
            { text: 'Confirm', handler: () => void handleBulkSubmit() },
          ]}
        />

        <IonToast
          isOpen={!!toast}
          message={toast?.msg || ''}
          duration={4000}
          color={toast?.color || 'dark'}
          onDidDismiss={() => setToast(null)}
        />
      </IonContent>
    </IonPage>
  );
};

export default AdminAttendance;
