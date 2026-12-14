import React, { useEffect, useState } from 'react';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonCard,
  IonCardContent,
  IonButton,
  IonIcon,
  IonBadge,
  IonList,
  IonItem,
  IonLabel,
  IonSegment,
  IonSegmentButton,
  IonModal,
  IonInput,
  IonTextarea,
  IonToast,
  IonAlert,
  IonSelect,
  IonSelectOption,
  IonButtons,
} from '@ionic/react';
import {
  checkmarkCircleOutline,
  closeCircleOutline,
  eyeOutline,
  cashOutline,
  alertCircleOutline,
  closeOutline,
  calendarOutline,
  chevronBackOutline,
  chevronForwardOutline,
} from 'ionicons/icons';
import { paymentService, residentService, rentService } from '../../services';

const formatLocalDateStr = (d = new Date()) => {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

const getCurrentDateStr = () => formatLocalDateStr(new Date());
const getCurrentMonthStr = () => getCurrentDateStr().slice(0, 7);

const CALENDAR_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const clampDayInMonth = (year: number, monthNum1Based: number, day: number) => {
  const maxDays = new Date(year, monthNum1Based, 0).getDate();
  return Math.max(1, Math.min(day, maxDays));
};

const buildDateStr = (year: number, monthNum1Based: number, day: number) => {
  const clamped = clampDayInMonth(year, monthNum1Based, day);
  return `${year}-${String(monthNum1Based).padStart(2, '0')}-${String(clamped).padStart(2, '0')}`;
};

const shiftYearMonth = (ymd: string, deltaMonths: number) => {
  const [y, m, d] = ymd.split('-').map(Number);
  const shiftedFirst = new Date(y, m - 1 + deltaMonths, 1);
  return buildDateStr(shiftedFirst.getFullYear(), shiftedFirst.getMonth() + 1, d || 1);
};

const CALENDAR_MONTHS = [
  { num: '01', short: 'Jan', full: 'January' },
  { num: '02', short: 'Feb', full: 'February' },
  { num: '03', short: 'Mar', full: 'March' },
  { num: '04', short: 'Apr', full: 'April' },
  { num: '05', short: 'May', full: 'May' },
  { num: '06', short: 'Jun', full: 'June' },
  { num: '07', short: 'Jul', full: 'July' },
  { num: '08', short: 'Aug', full: 'August' },
  { num: '09', short: 'Sep', full: 'September' },
  { num: '10', short: 'Oct', full: 'October' },
  { num: '11', short: 'Nov', full: 'November' },
  { num: '12', short: 'Dec', full: 'December' },
];

const AdminPayments: React.FC = () => {
  const [tab, setTab] = useState<'pending' | 'all' | 'cash'>('pending');
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [residents, setResidents] = useState<any[]>([]);
  const [rentRecords, setRentRecords] = useState<any[]>([]);
  const [selectedSubmission, setSelectedSubmission] = useState<any>(null);
  const [rejectionModalOpen, setRejectionModalOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionSubmissionId, setActionSubmissionId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Cash payment form state
  const [cashResidentId, setCashResidentId] = useState('');
  const [cashRentRecordId, setCashRentRecordId] = useState('');
  const [cashRentDate, setCashRentDate] = useState<string>(getCurrentDateStr);
  const [cashRentMonth, setCashRentMonth] = useState<string>(getCurrentMonthStr);
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [tempPickerDate, setTempPickerDate] = useState<string>(getCurrentDateStr);
  const [pickerViewMode, setPickerViewMode] = useState<'days' | 'months'>('days');
  const [cashAmount, setCashAmount] = useState<number>(0);
  const [cashPlanType, setCashPlanType] = useState<'monthly' | 'quarterly' | 'yearly'>('monthly');
  const [cashRemarks, setCashRemarks] = useState('');

  const formatMonthLabel = (ym: string) => {
    if (!ym || !/^\d{4}-\d{2}$/.test(ym)) return 'Choose Month';
    const [year, month] = ym.split('-').map(Number);
    return new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(new Date(year, month - 1, 1));
  };

  const formatDateLabel = (ymd: string, short = false) => {
    if (!ymd || !/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return 'Choose Date';
    const [year, month, day] = ymd.split('-').map(Number);
    return new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: short ? 'short' : 'long',
      year: 'numeric',
    }).format(new Date(year, month - 1, day));
  };

  const applyDateSelection = (
    dateYmd: string,
    resId: string,
    records: any[],
    plan: 'monthly' | 'quarterly' | 'yearly'
  ) => {
    const validYmd = /^\d{4}-\d{2}-\d{2}$/.test(dateYmd) ? dateYmd : getCurrentDateStr();
    const monthYm = validYmd.slice(0, 7);
    setCashRentDate(validYmd);
    setCashRentMonth(monthYm);
    const matching = records.find((r: any) => r.rentMonth === monthYm);
    if (matching) {
      setCashRentRecordId(matching._id);
      setCashAmount(Number(matching.outstandingAmount || 0));
      return;
    }
    setCashRentRecordId('');
    const selectedRes = residents.find((r) => r._id === resId);
    const baseRent = Number(selectedRes?.monthlyRent || selectedRes?.roomId?.defaultRent || 0);
    const multiplier = plan === 'yearly' ? 12 : plan === 'quarterly' ? 6 : 1;
    setCashAmount(baseRent * multiplier);
  };

  const loadData = async () => {
    try {
      const statusFilter = tab === 'pending' ? 'Pending' : undefined;
      const [subs, resList] = await Promise.all([
        paymentService.getSubmissions(statusFilter ? { status: statusFilter } : {}),
        residentService.getAll(),
      ]);
      setSubmissions(subs);
      setResidents(resList);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadData();
  }, [tab]);

  const handleApprove = async (id: string) => {
    try {
      await paymentService.approvePayment(id);
      setToastMessage('Payment approved successfully! Receipt generated & resident notified.');
      await loadData();
    } catch (err: any) {
      setToastMessage(err.response?.data?.error || 'Failed to approve payment');
    }
  };

  const handleReject = async () => {
    if (!actionSubmissionId || !rejectionReason.trim()) {
      setToastMessage('Please enter a rejection reason.');
      return;
    }
    try {
      await paymentService.rejectPayment(actionSubmissionId, rejectionReason);
      setToastMessage('Payment proof rejected. Resident notified with reason.');
      setRejectionModalOpen(false);
      setRejectionReason('');
      setActionSubmissionId(null);
      await loadData();
    } catch (err: any) {
      setToastMessage(err.response?.data?.error || 'Failed to reject payment');
    }
  };

  const handleResidentChangeForCash = async (resId: string) => {
    setCashResidentId(resId);
    if (!resId) {
      setRentRecords([]);
      setCashRentRecordId('');
      setCashAmount(0);
      return;
    }
    try {
      const allRecords = await rentService.getRentRecords({ residentId: resId });
      const records = (allRecords || []).filter((r: any) => r.status !== 'Paid');
      setRentRecords(records);
      if (records.length > 0) {
        const targetRecord = records.find((r: any) => r.rentMonth === cashRentMonth) || records[0];
        const targetYm = targetRecord.rentMonth || getCurrentMonthStr();
        const [ty, tm] = targetYm.split('-').map(Number);
        const currentDay = Number((cashRentDate || getCurrentDateStr()).split('-')[2] || 1);
        setCashRentMonth(targetYm);
        setCashRentDate(buildDateStr(ty, tm, currentDay));
        setCashRentRecordId(targetRecord._id);
        setCashAmount(Number(targetRecord.outstandingAmount || 0));
      } else {
        applyDateSelection(cashRentDate || getCurrentDateStr(), resId, [], cashPlanType);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleRecordCash = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericCash = Number(cashAmount);
    if (!cashResidentId || !cashRentMonth) {
      setToastMessage('Please select resident and rent date.');
      return;
    }
    if (!Number.isFinite(numericCash) || numericCash <= 0) {
      setToastMessage('Please enter a valid cash amount greater than ₹0.');
      return;
    }
    try {
      await paymentService.recordCash({
        residentId: cashResidentId,
        rentRecordId: cashRentRecordId || undefined,
        rentMonth: cashRentMonth,
        paymentDate: cashRentDate,
        amount: Number(cashAmount),
        remarks: cashRemarks,
        planType: cashPlanType,
      });
      setToastMessage('Cash payment recorded and official receipt generated!');
      setCashRemarks('');
      setCashResidentId('');
      setCashRentRecordId('');
      setCashRentDate(getCurrentDateStr());
      setCashRentMonth(getCurrentMonthStr());
      setRentRecords([]);
      setCashAmount(0);
      await loadData();
      setTab('all');
    } catch (err: any) {
      setToastMessage(err.response?.data?.error || 'Failed to record cash');
    }
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Payment Verification</IonTitle>
        </IonToolbar>
        <IonSegment value={tab} onIonChange={(e) => setTab(e.detail.value as any)}>
          <IonSegmentButton value="pending">
            <IonLabel>Pending</IonLabel>
          </IonSegmentButton>
          <IonSegmentButton value="all">
            <IonLabel>All Records</IonLabel>
          </IonSegmentButton>
          <IonSegmentButton value="cash">
            <IonLabel>Record Cash</IonLabel>
          </IonSegmentButton>
        </IonSegment>
      </IonHeader>

      <IonContent className="ion-padding" style={{ '--background': '#090c12' }}>
        <style>{`
          ion-modal.ht-month-picker-modal {
            --height: auto !important;
            --max-height: 85vh !important;
            --border-radius: 26px 26px 0 0 !important;
            --background: #f7f5f0 !important;
            align-items: flex-end !important;
          }
          @media (min-width: 700px) {
            ion-modal.ht-month-picker-modal {
              --width: 420px !important;
              --height: auto !important;
              --border-radius: 24px !important;
              align-items: center !important;
            }
            ion-modal.ht-month-picker-modal::part(content) {
              border-radius: 24px !important;
            }
          }
          .ht-cal-sheet {
            background: #f7f5f0;
            color: #303b3c;
            padding: 18px 18px calc(20px + var(--ion-safe-area-bottom, env(safe-area-inset-bottom, 0px)));
            display: flex;
            flex-direction: column;
            gap: 14px;
          }
          .ht-cal-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
          }
          .ht-cal-title-wrap {
            display: flex;
            align-items: center;
            gap: 10px;
          }
          .ht-cal-icon-badge {
            width: 38px;
            height: 38px;
            border-radius: 12px;
            background: linear-gradient(145deg, #397b80 0%, #326d75 100%);
            color: #f2c982;
            display: grid;
            place-items: center;
            font-size: 19px;
            box-shadow: 0 4px 12px rgba(50, 109, 117, 0.22);
          }
          .ht-cal-close-btn {
            appearance: none;
            width: 34px;
            height: 34px;
            border-radius: 50%;
            border: 1px solid #dfe5e2;
            background: #ffffff;
            color: #303b3c;
            display: grid;
            place-items: center;
            font-size: 19px;
            cursor: pointer;
          }
          .ht-cal-year-bar {
            display: flex;
            align-items: center;
            justify-content: space-between;
            background: #ffffff;
            border: 1px solid #e5ebe7;
            border-radius: 14px;
            padding: 6px 8px;
          }
          .ht-cal-year-nav {
            appearance: none;
            width: 34px;
            height: 34px;
            border-radius: 10px;
            border: none;
            background: #eaf1ee;
            color: #25565d;
            display: grid;
            place-items: center;
            font-size: 18px;
            cursor: pointer;
          }
          .ht-cal-year-label {
            appearance: none;
            border: none;
            background: transparent;
            font-family: 'Manrope', sans-serif;
            font-size: 16.5px;
            font-weight: 800;
            color: #303b3c;
            letter-spacing: -0.02em;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 4px 10px;
            border-radius: 10px;
          }
          .ht-cal-year-label:hover {
            background: #f2f7f5;
          }
          .ht-cal-mode-pill {
            font-size: 10.5px;
            font-weight: 700;
            color: #25565d;
            background: #eaf1ee;
            padding: 2px 7px;
            border-radius: 999px;
          }
          .ht-cal-weekdays {
            display: grid;
            grid-template-columns: repeat(7, minmax(0, 1fr));
            gap: 6px;
            padding: 0 2px;
          }
          .ht-cal-weekday {
            text-align: center;
            font-family: 'Manrope', sans-serif;
            font-size: 11px;
            font-weight: 800;
            color: #7d918a;
            text-transform: uppercase;
            letter-spacing: 0.03em;
          }
          .ht-cal-days-grid {
            display: grid;
            grid-template-columns: repeat(7, minmax(0, 1fr));
            gap: 6px;
          }
          .ht-cal-day-btn {
            appearance: none;
            position: relative;
            border: 1.5px solid #e5ebe7;
            background: #ffffff;
            color: #303b3c;
            border-radius: 12px;
            min-height: 42px;
            padding: 4px 2px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 1px;
            font-family: 'Manrope', sans-serif;
            font-size: 13.5px;
            font-weight: 700;
            cursor: pointer;
            transition: all 0.16s ease;
          }
          .ht-cal-day-btn.is-current:not(.is-selected) {
            border-color: #9dc2be;
            background: #f2f7f5;
          }
          .ht-cal-day-btn.is-selected {
            background: linear-gradient(145deg, #397b80 0%, #326d75 100%);
            border-color: #25565d;
            color: #ffffff;
            box-shadow: 0 6px 14px rgba(50, 109, 117, 0.25);
          }
          .ht-cal-day-sub {
            font-size: 8.5px;
            font-weight: 800;
            line-height: 1;
            color: #25565d;
          }
          .ht-cal-day-btn.is-selected .ht-cal-day-sub {
            color: #f2c982;
          }
          .ht-cal-grid {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 9px;
          }
          .ht-cal-month-btn {
            appearance: none;
            position: relative;
            border: 1.5px solid #e5ebe7;
            background: #ffffff;
            color: #303b3c;
            border-radius: 14px;
            padding: 12px 6px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 3px;
            font-family: 'Manrope', sans-serif;
            font-size: 14px;
            font-weight: 700;
            cursor: pointer;
            transition: all 0.16s ease;
          }
          .ht-cal-month-btn.is-current:not(.is-selected) {
            border-color: #9dc2be;
            background: #f2f7f5;
          }
          .ht-cal-month-btn.is-selected {
            background: linear-gradient(145deg, #397b80 0%, #326d75 100%);
            border-color: #25565d;
            color: #ffffff;
            box-shadow: 0 6px 14px rgba(50, 109, 117, 0.25);
          }
          .ht-cal-month-sub {
            font-size: 10px;
            font-weight: 700;
            color: #7d918a;
          }
          .ht-cal-month-btn.is-selected .ht-cal-month-sub {
            color: #f2c982;
          }
          .ht-cal-month-due {
            font-size: 9.5px;
            font-weight: 800;
            padding: 1px 6px;
            border-radius: 999px;
            background: #fef3c7;
            color: #92400e;
          }
          .ht-cal-month-btn.is-selected .ht-cal-month-due {
            background: rgba(242, 201, 130, 0.22);
            color: #f2c982;
          }
          .ht-cal-actions {
            display: grid;
            grid-template-columns: 1fr 1.4fr;
            gap: 10px;
            padding-top: 2px;
          }
          .ht-cal-cancel-btn {
            appearance: none;
            height: 44px;
            border-radius: 13px;
            border: 1.5px solid #cbd5e1;
            background: #ffffff;
            color: #303b3c;
            font-family: 'Manrope', sans-serif;
            font-size: 14px;
            font-weight: 700;
            cursor: pointer;
          }
          .ht-cal-apply-btn {
            appearance: none;
            height: 44px;
            border-radius: 13px;
            border: none;
            background: linear-gradient(145deg, #397b80 0%, #326d75 100%);
            color: #ffffff;
            font-family: 'Manrope', sans-serif;
            font-size: 14px;
            font-weight: 800;
            cursor: pointer;
            box-shadow: 0 6px 16px rgba(50, 109, 117, 0.24);
          }
        `}</style>
        {tab !== 'cash' ? (
          <div>
            <div style={{ marginBottom: '12px', fontSize: '13px', color: '#64748b' }}>
              Showing {submissions.length} submission(s)
            </div>

            {submissions.map((sub) => (
              <IonCard key={sub._id} style={{ margin: '0 0 16px 0', background: '#111723', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
                <IonCardContent style={{ padding: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <h3 style={{ fontSize: '17px', fontWeight: '800', color: '#ffffff', margin: '0 0 4px 0' }}>
                        {sub.residentId?.fullName || 'Resident'}
                      </h3>
                      <p style={{ margin: '0 0 4px 0', fontSize: '13px', color: '#94a3b8' }}>
                        Rent Month: <strong style={{ color: '#ffffff' }}>{sub.rentMonth}</strong> • Plan: <strong style={{ color: '#facc15', textTransform: 'capitalize' }}>{sub.planType || 'monthly'} ({sub.planDurationMonths || 1} mo)</strong> • Method: <strong style={{ color: '#ffffff' }}>{sub.paymentMethod}</strong>
                      </p>
                      {sub.periodCovered && (
                        <p style={{ margin: '0 0 4px 0', fontSize: '12px', color: '#38bdf8' }}>
                          Period Covered: <strong>{sub.periodCovered}</strong>
                        </p>
                      )}
                      <p style={{ margin: '0 0 4px 0', fontSize: '13px', color: '#64748b' }}>
                        UTR / Txn ID: <code style={{ color: '#38bdf8' }}>{sub.transactionId || 'None'}</code>
                      </p>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '18px', fontWeight: '800', color: '#a3e635' }}>
                        ₹{sub.amount.toLocaleString('en-IN')}
                      </div>
                      <IonBadge color={sub.status === 'Approved' ? 'success' : sub.status === 'Pending' ? 'warning' : 'danger'}>
                        {sub.status}
                      </IonBadge>
                    </div>
                  </div>

                  {sub.remarks && (
                    <div style={{ background: 'rgba(255, 255, 255, 0.05)', padding: '8px 12px', borderRadius: '8px', fontSize: '12px', marginTop: '8px', color: '#cbd5e1' }}>
                      <strong>Remarks:</strong> {sub.remarks}
                    </div>
                  )}

                  {sub.rejectionReason && (
                    <div style={{ background: 'rgba(248, 113, 113, 0.1)', padding: '8px 12px', borderRadius: '8px', fontSize: '12px', marginTop: '8px', color: '#f87171', border: '1px solid rgba(248, 113, 113, 0.2)' }}>
                      <strong>Rejection Reason:</strong> {sub.rejectionReason}
                    </div>
                  )}

                  {sub.status === 'Pending' && (
                    <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
                      <IonButton
                        expand="block"
                        color="success"
                        style={{ flex: 1 }}
                        onClick={() => handleApprove(sub._id)}
                      >
                        <IonIcon icon={checkmarkCircleOutline} slot="start" />
                        Approve
                      </IonButton>
                      <IonButton
                        expand="block"
                        color="danger"
                        fill="outline"
                        style={{ flex: 1 }}
                        onClick={() => {
                          setActionSubmissionId(sub._id);
                          setRejectionModalOpen(true);
                        }}
                      >
                        <IonIcon icon={closeCircleOutline} slot="start" />
                        Reject
                      </IonButton>
                    </div>
                  )}
                </IonCardContent>
              </IonCard>
            ))}

            {submissions.length === 0 && (
              <div style={{ textAlign: 'center', padding: '40px 20px', color: '#94a3b8' }}>
                <IonIcon icon={checkmarkCircleOutline} style={{ fontSize: '48px', color: '#22c55e', marginBottom: '8px' }} />
                <h3>No pending payment submissions</h3>
                <p>All resident payment submissions have been reviewed and verified.</p>
              </div>
            )}
          </div>
        ) : (
          <IonCard style={{ margin: 0 }}>
            <IonCardContent style={{ padding: '20px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: '800', marginBottom: '16px', color: '#0f172a' }}>
                Record Cash Rent Payment
              </h2>
              <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '20px' }}>
                Recording cash will instantly mark rent ledger updated, generate an official receipt, and notify the resident.
              </p>

              <form onSubmit={handleRecordCash}>
                <IonItem lines="inset" style={{ '--padding-start': '0px', marginBottom: '16px' }}>
                  <IonLabel position="stacked" style={{ fontWeight: '600' }}>Select Resident *</IonLabel>
                  <IonSelect
                    value={cashResidentId}
                    placeholder="Choose Resident"
                    onIonChange={(e) => handleResidentChangeForCash(e.detail.value)}
                  >
                    {residents.map((r) => (
                      <IonSelectOption key={r._id} value={r._id}>
                        {r.fullName} ({r.phone})
                      </IonSelectOption>
                    ))}
                  </IonSelect>
                </IonItem>

                <IonItem
                  button
                  detail={false}
                  lines="inset"
                  style={{ '--padding-start': '0px', marginBottom: '16px' }}
                  onClick={() => {
                    setTempPickerDate(cashRentDate || getCurrentDateStr());
                    setPickerViewMode('days');
                    setMonthPickerOpen(true);
                  }}
                >
                  <IonLabel position="stacked" style={{ fontWeight: '600' }}>Select Rent Date & Month *</IonLabel>
                  <div
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 0 6px',
                      gap: '8px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                      <IonIcon icon={calendarOutline} style={{ color: '#326d75', fontSize: '18px', flexShrink: 0 }} />
                      <span style={{ fontSize: '15px', fontWeight: 600, color: '#1e293b' }}>
                        {formatDateLabel(cashRentDate)}
                      </span>
                    </div>
                    {(() => {
                      const matched = rentRecords.find((r) => r.rentMonth === cashRentMonth);
                      if (matched) {
                        return (
                          <IonBadge color="warning" style={{ fontSize: '11px' }}>
                            Due: ₹{Number(matched.outstandingAmount || 0).toLocaleString('en-IN')}
                          </IonBadge>
                        );
                      }
                      return (
                        <IonBadge color="light" style={{ fontSize: '11px', color: '#326d75' }}>
                          {cashRentDate}
                        </IonBadge>
                      );
                    })()}
                  </div>
                </IonItem>

                <IonItem lines="inset" style={{ '--padding-start': '0px', marginBottom: '16px' }}>
                  <IonLabel position="stacked" style={{ fontWeight: '600' }}>Payment Plan</IonLabel>
                  <IonSelect
                    value={cashPlanType}
                    onIonChange={(e) => {
                      const nextPlan = e.detail.value as 'monthly' | 'quarterly' | 'yearly';
                      setCashPlanType(nextPlan);
                      if (!cashRentRecordId && cashResidentId) {
                        applyDateSelection(cashRentDate, cashResidentId, rentRecords, nextPlan);
                      }
                    }}
                  >
                    <IonSelectOption value="monthly">Monthly (1 Month)</IonSelectOption>
                    <IonSelectOption value="quarterly">Quarterly (6 Months)</IonSelectOption>
                    <IonSelectOption value="yearly">Yearly (12 Months)</IonSelectOption>
                  </IonSelect>
                </IonItem>

                <IonItem lines="inset" style={{ '--padding-start': '0px', marginBottom: '16px' }}>
                  <IonLabel position="stacked" style={{ fontWeight: '600' }}>Amount Received (INR) *</IonLabel>
                  <IonInput
                    type="number"
                    value={cashAmount}
                    onIonChange={(e) => setCashAmount(Number(e.detail.value!))}
                    required
                  />
                </IonItem>

                <IonItem lines="inset" style={{ '--padding-start': '0px', marginBottom: '24px' }}>
                  <IonLabel position="stacked" style={{ fontWeight: '600' }}>Remarks / Handover Note</IonLabel>
                  <IonInput
                    value={cashRemarks}
                    placeholder="e.g. Handed directly at reception"
                    onIonChange={(e) => setCashRemarks(e.detail.value!)}
                  />
                </IonItem>

                <IonButton expand="block" type="submit" color="primary" style={{ height: '48px' }}>
                  Confirm Cash Received & Issue Receipt
                </IonButton>
              </form>
            </IonCardContent>
          </IonCard>
        )}

        {/* Calendar Date & Month Picker Modal */}
        <IonModal
          isOpen={monthPickerOpen}
          onDidDismiss={() => setMonthPickerOpen(false)}
          className="ht-month-picker-modal"
        >
          {(() => {
            const safeTempDate = (tempPickerDate && /^\d{4}-\d{2}-\d{2}$/.test(tempPickerDate))
              ? tempPickerDate
              : getCurrentDateStr();
            const safeTempMonth = safeTempDate.slice(0, 7);
            const [pickerYear, pickerMonthNumVal, pickerDayVal] = safeTempDate.split('-').map(Number);
            const realTodayYmd = getCurrentDateStr();
            const realNowYm = realTodayYmd.slice(0, 7);
            const matchedPreview = rentRecords.find((r) => r.rentMonth === safeTempMonth);

            const firstWeekday = new Date(pickerYear, pickerMonthNumVal - 1, 1).getDay();
            const daysInMonth = new Date(pickerYear, pickerMonthNumVal, 0).getDate();

            return (
              <div className="ht-cal-sheet">
                <div className="ht-cal-header">
                  <div className="ht-cal-title-wrap">
                    <span className="ht-cal-icon-badge" aria-hidden="true">
                      <IonIcon icon={calendarOutline} />
                    </span>
                    <div>
                      <div style={{ fontSize: '16px', fontWeight: 800, color: '#303b3c', lineHeight: 1.2 }}>
                        {pickerViewMode === 'days' ? 'Select Rent Date' : 'Select Rent Month'}
                      </div>
                      <div style={{ fontSize: '11.5px', fontWeight: 500, color: '#64748b' }}>
                        {formatDateLabel(safeTempDate)}
                        {matchedPreview
                          ? ` • Due ₹${Number(matchedPreview.outstandingAmount || 0).toLocaleString('en-IN')}`
                          : ''}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="ht-cal-close-btn"
                    onClick={() => setMonthPickerOpen(false)}
                    aria-label="Close calendar"
                  >
                    <IonIcon icon={closeOutline} />
                  </button>
                </div>

                {rentRecords.length > 0 && (
                  <div>
                    <div style={{ fontSize: '10.5px', fontWeight: 800, color: '#64748b', letterSpacing: '0.04em', marginBottom: '6px' }}>
                      PENDING CYCLES FOR RESIDENT
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {rentRecords.map((rec) => {
                        const activeChip = safeTempMonth === rec.rentMonth;
                        return (
                          <button
                            key={rec._id}
                            type="button"
                            onClick={() => {
                              const [cy, cm] = String(rec.rentMonth).split('-').map(Number);
                              if (cy && cm) {
                                setTempPickerDate(buildDateStr(cy, cm, pickerDayVal));
                              }
                            }}
                            style={{
                              appearance: 'none',
                              border: activeChip ? '1.5px solid #25565d' : '1px solid #cbd5e1',
                              background: activeChip ? '#326d75' : '#ffffff',
                              color: activeChip ? '#ffffff' : '#25565d',
                              borderRadius: '999px',
                              padding: '5px 11px',
                              fontSize: '11.5px',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            {formatMonthLabel(rec.rentMonth)} • ₹{Number(rec.outstandingAmount || 0).toLocaleString('en-IN')}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="ht-cal-year-bar">
                  <button
                    type="button"
                    className="ht-cal-year-nav"
                    onClick={() => {
                      if (pickerViewMode === 'days') {
                        setTempPickerDate(shiftYearMonth(safeTempDate, -1));
                      } else {
                        setTempPickerDate(buildDateStr(pickerYear - 1, pickerMonthNumVal, pickerDayVal));
                      }
                    }}
                    aria-label={pickerViewMode === 'days' ? 'Previous month' : 'Previous year'}
                  >
                    <IonIcon icon={chevronBackOutline} />
                  </button>
                  <button
                    type="button"
                    className="ht-cal-year-label"
                    onClick={() => setPickerViewMode((m) => (m === 'days' ? 'months' : 'days'))}
                  >
                    <span>
                      {pickerViewMode === 'days' ? formatMonthLabel(safeTempMonth) : pickerYear}
                    </span>
                    <span className="ht-cal-mode-pill">
                      {pickerViewMode === 'days' ? 'Months' : 'Dates'}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="ht-cal-year-nav"
                    onClick={() => {
                      if (pickerViewMode === 'days') {
                        setTempPickerDate(shiftYearMonth(safeTempDate, 1));
                      } else {
                        setTempPickerDate(buildDateStr(pickerYear + 1, pickerMonthNumVal, pickerDayVal));
                      }
                    }}
                    aria-label={pickerViewMode === 'days' ? 'Next month' : 'Next year'}
                  >
                    <IonIcon icon={chevronForwardOutline} />
                  </button>
                </div>

                {pickerViewMode === 'days' ? (
                  <>
                    <div className="ht-cal-weekdays">
                      {CALENDAR_WEEKDAYS.map((wd) => (
                        <div key={wd} className="ht-cal-weekday">{wd}</div>
                      ))}
                    </div>
                    <div className="ht-cal-days-grid" role="listbox" aria-label={`Dates of ${formatMonthLabel(safeTempMonth)}`}>
                      {Array.from({ length: firstWeekday }).map((_, idx) => (
                        <div key={`empty-${idx}`} aria-hidden="true" />
                      ))}
                      {Array.from({ length: daysInMonth }).map((_, idx) => {
                        const dayNum = idx + 1;
                        const ymd = buildDateStr(pickerYear, pickerMonthNumVal, dayNum);
                        const isSelected = safeTempDate === ymd;
                        const isToday = realTodayYmd === ymd;
                        return (
                          <button
                            key={ymd}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            className={`ht-cal-day-btn ${isSelected ? 'is-selected' : ''} ${isToday ? 'is-current' : ''}`}
                            onClick={() => setTempPickerDate(ymd)}
                          >
                            <span>{dayNum}</span>
                            {isToday && <span className="ht-cal-day-sub">Today</span>}
                          </button>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <div className="ht-cal-grid" role="listbox" aria-label={`Months of ${pickerYear}`}>
                    {CALENDAR_MONTHS.map((m) => {
                      const ym = `${pickerYear}-${m.num}`;
                      const isSelected = safeTempMonth === ym;
                      const isCurrent = realNowYm === ym;
                      const unpaidRec = rentRecords.find((r) => r.rentMonth === ym);
                      return (
                        <button
                          key={ym}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          className={`ht-cal-month-btn ${isSelected ? 'is-selected' : ''} ${isCurrent ? 'is-current' : ''}`}
                          onClick={() => {
                            setTempPickerDate(buildDateStr(pickerYear, Number(m.num), pickerDayVal));
                            setPickerViewMode('days');
                          }}
                        >
                          <span>{m.short}</span>
                          {unpaidRec ? (
                            <span className="ht-cal-month-due">
                              ₹{Number(unpaidRec.outstandingAmount || 0).toLocaleString('en-IN')}
                            </span>
                          ) : (
                            <span className="ht-cal-month-sub">{isCurrent ? 'Current' : m.num}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="ht-cal-actions">
                  <button
                    type="button"
                    className="ht-cal-cancel-btn"
                    onClick={() => setMonthPickerOpen(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="ht-cal-apply-btn"
                    onClick={() => {
                      applyDateSelection(safeTempDate, cashResidentId, rentRecords, cashPlanType);
                      setMonthPickerOpen(false);
                    }}
                  >
                    Apply {formatDateLabel(safeTempDate, true)}
                  </button>
                </div>
              </div>
            );
          })()}
        </IonModal>

        {/* Rejection Dialog Modal */}
        <IonModal isOpen={rejectionModalOpen} onDidDismiss={() => setRejectionModalOpen(false)}>
          <IonHeader>
            <IonToolbar color="danger">
              <IonTitle>Reject Payment Proof</IonTitle>
              <IonButtons slot="end">
                <IonButton onClick={() => setRejectionModalOpen(false)} style={{ color: '#ffffff', fontWeight: 800 }}>
                  <IonIcon icon={closeOutline} slot="start" style={{ fontSize: '20px' }} />
                  Cancel
                </IonButton>
              </IonButtons>
            </IonToolbar>
          </IonHeader>
          <IonContent className="ion-padding">
            <h3>Provide Rejection Reason</h3>
            <p style={{ fontSize: '13px', color: '#64748b' }}>
              The resident will receive a notification with this explanation and will be prompted to re-upload proof.
            </p>
            <IonItem lines="inset" style={{ '--padding-start': '0px', marginBottom: '20px' }}>
              <IonLabel position="stacked">Rejection Reason *</IonLabel>
              <IonTextarea
                rows={4}
                value={rejectionReason}
                placeholder="e.g. Invalid UTR number or screenshot blurry/unverified"
                onIonChange={(e) => setRejectionReason(e.detail.value!)}
              />
            </IonItem>
            <div style={{ display: 'flex', gap: '8px' }}>
              <IonButton expand="block" color="medium" fill="outline" style={{ flex: 1 }} onClick={() => setRejectionModalOpen(false)}>
                Cancel
              </IonButton>
              <IonButton expand="block" color="danger" style={{ flex: 1 }} onClick={handleReject}>
                Confirm Rejection
              </IonButton>
            </div>
          </IonContent>
        </IonModal>

        <IonToast
          isOpen={!!toastMessage}
          message={toastMessage || ''}
          duration={3000}
          onDidDismiss={() => setToastMessage(null)}
          color="dark"
        />
      </IonContent>
    </IonPage>
  );
};

export default AdminPayments;
