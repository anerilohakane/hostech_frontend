import React, { useEffect, useState } from 'react';
import {
  IonBadge,
  IonButton,
  IonButtons,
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
  arrowBackOutline,
  closeOutline,
  flagOutline,
  moonOutline,
  refreshOutline,
} from 'ionicons/icons';
import { useHistory } from 'react-router-dom';
import { attendanceService } from '../../services';
import '../admin/AdminAttendance.css';

const statusClassSuffix = (status: string) => status.replace(/\s+/g, '');
const getInitialMonthStr = () => new Date().toISOString().slice(0, 7);

const ResidentAttendance: React.FC = () => {
  const history = useHistory();

  const [month, setMonth] = useState<string>(getInitialMonthStr);
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [toast, setToast] = useState<{ msg: string; color?: 'success' | 'danger' | 'warning' } | null>(null);

  // Read-only correction request modal
  const [reportTarget, setReportTarget] = useState<any>(null);
  const [requestedStatus, setRequestedStatus] = useState<'Present' | 'On Leave' | 'Late Return'>('Present');
  const [reason, setReason] = useState<string>('');

  const loadMyAttendance = async (targetPage = page) => {
    setLoading(true);
    try {
      const res = await attendanceService.getMyAttendance({
        month: !startDate && !endDate ? month : undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        page: targetPage,
        limit: 15,
      });
      setData(res);
    } catch (err: any) {
      setToast({
        msg: err?.response?.data?.error || 'Failed to load your attendance history.',
        color: 'danger',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadMyAttendance(page);
  }, [month, startDate, endDate, page]);

  const handleSubmitCorrectionRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTarget) return;
    if (reason.trim().length < 5) {
      setToast({ msg: 'Please describe the issue in at least 5 characters.', color: 'warning' });
      return;
    }
    setLoading(true);
    try {
      await attendanceService.submitCorrectionRequest({
        attendanceId: reportTarget._id,
        requestedStatus,
        reason: reason.trim(),
      });
      setReportTarget(null);
      setReason('');
      setToast({
        msg: 'Correction request sent to PG Owner/Staff for review.',
        color: 'success',
      });
      await loadMyAttendance(page);
    } catch (err: any) {
      setToast({
        msg: err?.response?.data?.error || 'Could not submit correction request.',
        color: 'danger',
      });
    } finally {
      setLoading(false);
    }
  };

  const summary = data?.summary || {
    totalPresentDays: 0,
    totalAbsentDays: 0,
    totalLeaveDays: 0,
    attendancePercentage: 100,
  };
  const records = data?.records || [];
  const pagination = data?.pagination || { page: 1, totalPages: 1, total: 0 };
  const correctionRequests = data?.correctionRequests || [];

  return (
    <IonPage className="admin-attendance">
      <IonHeader>
        <IonToolbar className="att-toolbar">
          <IonButtons slot="start">
            <IonButton fill="clear" onClick={() => history.push('/resident/dashboard')}>
              <IonIcon icon={arrowBackOutline} slot="icon-only" />
            </IonButton>
          </IonButtons>
          <IonTitle style={{ fontWeight: 800 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <IonIcon icon={moonOutline} style={{ color: '#f2c982' }} />
              My Attendance (Read-Only)
            </span>
          </IonTitle>
          <IonButtons slot="end">
            <IonButton fill="clear" onClick={() => loadMyAttendance(page)}>
              <IonIcon icon={refreshOutline} slot="icon-only" />
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      <IonContent className="att-content">
        <IonLoading isOpen={loading} message="Loading your attendance..." />
        <main className="att-main">
          {/* Summary Cards */}
          <div className="att-summary-grid" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
            <div className="att-stat-card is-present">
              <span className="att-stat-label">Total Present Days</span>
              <strong className="att-stat-value" style={{ color: '#15803d' }}>
                {summary.totalPresentDays}
              </strong>
            </div>
            <div className="att-stat-card is-absent">
              <span className="att-stat-label">Total Absent Days</span>
              <strong className="att-stat-value" style={{ color: '#b91c1c' }}>
                {summary.totalAbsentDays}
              </strong>
            </div>
            <div className="att-stat-card is-leave">
              <span className="att-stat-label">Total Leave Days</span>
              <strong className="att-stat-value" style={{ color: '#b45309' }}>
                {summary.totalLeaveDays}
              </strong>
            </div>
            <div className="att-stat-card">
              <span className="att-stat-label">Attendance %</span>
              <strong className="att-stat-value" style={{ color: '#326d75' }}>
                {summary.attendancePercentage}%
              </strong>
            </div>
          </div>

          {/* Month & Date Range Filters */}
          <div className="att-card">
            <div className="att-filter-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
              <div className="att-field">
                <label>Month Filter</label>
                <input
                  type="month"
                  value={month}
                  onChange={(e) => {
                    setMonth(e.target.value);
                    setStartDate('');
                    setEndDate('');
                    setPage(1);
                  }}
                />
              </div>
              <div className="att-field">
                <label>From Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    setPage(1);
                  }}
                />
              </div>
              <div className="att-field">
                <label>To Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => {
                    setEndDate(e.target.value);
                    setPage(1);
                  }}
                />
              </div>
            </div>
            {(startDate || endDate) && (
              <div style={{ marginTop: '10px' }}>
                <IonButton
                  size="small"
                  fill="clear"
                  onClick={() => {
                    setStartDate('');
                    setEndDate('');
                    setPage(1);
                  }}
                >
                  Clear Custom Range (Use Month)
                </IonButton>
              </div>
            )}
          </div>

          {/* Read-Only History */}
          <div className="att-card">
            <h3 style={{ margin: '0 0 12px', fontSize: '15px', fontWeight: 800 }}>
              Night Attendance History
            </h3>
            {records.length === 0 ? (
              <div style={{ color: '#64748b', fontSize: '13px', padding: '12px 0' }}>
                No night attendance records found for this period.
              </div>
            ) : (
              records.map((rec: any) => (
                <div
                  key={rec._id}
                  style={{
                    padding: '12px 0',
                    borderBottom: '1px solid #edf1ee',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <div>
                      <strong style={{ fontSize: '14px', color: '#1e293b' }}>{rec.attendanceDate}</strong>
                      <div style={{ fontSize: '12px', color: '#64748b' }}>
                        {rec.propertyId?.name || 'PG Property'}
                        {(rec.updatedAt || rec.markedAt) &&
                          ` • Updated ${new Date(rec.updatedAt || rec.markedAt).toLocaleString('en-IN')}`}
                      </div>
                    </div>
                    <span className={`att-status-badge att-status-${statusClassSuffix(rec.status)}`}>
                      {rec.status}
                    </span>
                  </div>
                  {rec.remarks && (
                    <div style={{ fontSize: '12.5px', color: '#475569' }}>Remarks: {rec.remarks}</div>
                  )}
                  <div>
                    <button
                      type="button"
                      className="att-pill-btn"
                      onClick={() => {
                        setReportTarget(rec);
                        setRequestedStatus(rec.status === 'Absent' ? 'Present' : 'Late Return');
                        setReason('');
                      }}
                    >
                      <IonIcon icon={flagOutline} /> Report Incorrect Attendance
                    </button>
                  </div>
                </div>
              ))
            )}

            {pagination.totalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px' }}>
                <IonButton size="small" fill="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                  Previous
                </IonButton>
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#64748b' }}>
                  Page {pagination.page} of {pagination.totalPages} ({pagination.total} records)
                </span>
                <IonButton
                  size="small"
                  fill="outline"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </IonButton>
              </div>
            )}
          </div>

          {/* Correction Requests Status */}
          {correctionRequests.length > 0 && (
            <div className="att-card">
              <h3 style={{ margin: '0 0 12px', fontSize: '15px', fontWeight: 800 }}>
                My Correction Requests
              </h3>
              {correctionRequests.map((req: any) => (
                <div key={req._id} style={{ padding: '10px 0', borderBottom: '1px solid #edf1ee' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: '13.5px' }}>
                      {req.attendanceDate}: {req.currentStatus} → {req.requestedStatus}
                    </strong>
                    <IonBadge color={req.status === 'Approved' ? 'success' : req.status === 'Rejected' ? 'danger' : 'warning'}>
                      {req.status}
                    </IonBadge>
                  </div>
                  <div style={{ fontSize: '12px', color: '#64748b', marginTop: '3px' }}>Reason: {req.reason}</div>
                  {req.reviewRemarks && (
                    <div style={{ fontSize: '12px', color: '#326d75', marginTop: '2px' }}>
                      Owner Response: {req.reviewRemarks}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </main>

        {/* Report Incorrect Attendance Modal */}
        <IonModal isOpen={!!reportTarget} onDidDismiss={() => setReportTarget(null)}>
          <IonHeader>
            <IonToolbar className="att-toolbar">
              <IonTitle>Report Incorrect Attendance</IonTitle>
              <IonButtons slot="end">
                <IonButton onClick={() => setReportTarget(null)}>
                  <IonIcon icon={closeOutline} />
                </IonButton>
              </IonButtons>
            </IonToolbar>
          </IonHeader>
          <IonContent className="ion-padding">
            <form onSubmit={handleSubmitCorrectionRequest} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <p style={{ fontSize: '13px', color: '#475569' }}>
                Date: <strong>{reportTarget?.attendanceDate}</strong> (Marked: <strong>{reportTarget?.status}</strong>). Submitting a request notifies your PG Owner/Staff for review; tenants cannot edit records directly.
              </p>
              <div className="att-field">
                <label>Requested Status</label>
                <select value={requestedStatus} onChange={(e) => setRequestedStatus(e.target.value as any)}>
                  <option value="Present">Present</option>
                  <option value="On Leave">On Leave</option>
                  <option value="Late Return">Late Return</option>
                </select>
              </div>
              <div className="att-field">
                <label>Explanation / Reason *</label>
                <textarea
                  rows={3}
                  required
                  value={reason}
                  placeholder="Explain why this attendance entry should be reviewed"
                  onChange={(e) => setReason(e.target.value)}
                />
              </div>
              <IonButton type="submit" expand="block" style={{ '--background': '#326d75', fontWeight: 700 }}>
                Submit Correction Request
              </IonButton>
            </form>
          </IonContent>
        </IonModal>

        <IonToast
          isOpen={!!toast}
          message={toast?.msg || ''}
          duration={3500}
          color={toast?.color || 'dark'}
          onDidDismiss={() => setToast(null)}
        />
      </IonContent>
    </IonPage>
  );
};

export default ResidentAttendance;
