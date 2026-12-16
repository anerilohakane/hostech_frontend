import React, { useMemo, useState } from 'react';
import { IonIcon, IonModal } from '@ionic/react';
import {
  addOutline,
  callOutline,
  cashOutline,
  checkmarkCircleOutline,
  closeOutline,
  createOutline,
  documentAttachOutline,
  flashOutline,
  peopleOutline,
  personOutline,
  refreshOutline,
  timeOutline,
} from 'ionicons/icons';
import { expenseService } from '../../services';
import {
  extractErrorMessage,
  launchUpiIntentUrl,
  MONEY,
  PaymentMethod,
  PendingUpiPrompt,
} from './expenseTypes';
import { PartialPaymentSummary } from './PartialPaymentSummary';

const STAFF_ROLES = [
  'Housekeeper',
  'Cook',
  'Security Guard',
  'Warden',
  'Caretaker',
  'Cleaner',
  'Maintenance',
  'Manager',
  'Other',
];

interface Props {
  properties: any[];
  selectedProperty: string;
  filterMonth: string;
  canManage: boolean;
  staffTracker: { summary: any; staff: any[] };
  onReload: () => Promise<void>;
  onToast: (msg: string) => void;
  onLaunchUpi: (prompt: PendingUpiPrompt) => void;
}

export const ExpenseStaffTab: React.FC<Props> = ({
  properties,
  selectedProperty,
  filterMonth,
  canManage,
  staffTracker,
  onReload,
  onToast,
  onLaunchUpi,
}) => {
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'active' | 'inactive' | 'all'>('active');
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);

  // Add/Edit Staff Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<any>(null);
  const [showOptionalBank, setShowOptionalBank] = useState(false);
  const [staffForm, setStaffForm] = useState({
    propertyId: '',
    fullName: '',
    roleTitle: 'Housekeeper',
    phone: '',
    email: '',
    address: '',
    joiningDate: '',
    salaryType: 'Monthly' as 'Monthly' | 'Daily' | 'Custom',
    monthlySalary: '',
    salaryDueDay: '5',
    defaultPaymentMethod: 'Cash' as PaymentMethod,
    upiId: '',
    accountName: '',
    bankName: '',
    accountNumber: '',
    ifscCode: '',
    emergencyName: '',
    emergencyPhone: '',
    emergencyRelation: '',
    notes: '',
  });
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [docFile, setDocFile] = useState<File | null>(null);

  // Staff Details Modal
  const [detailData, setDetailData] = useState<any>(null);

  // Pay Salary Modal
  const [payTarget, setPayTarget] = useState<any>(null);
  const [payForm, setPayForm] = useState({
    amount: '',
    paymentMethod: 'Cash' as PaymentMethod,
    paymentReference: '',
    paymentDate: new Date().toISOString().slice(0, 10),
    daysWorked: '30',
    bonusAmount: '0',
    advanceDeduction: '0',
    otherDeductions: '0',
    adjustmentReason: '',
    isAdvance: false,
    notes: '',
  });
  const [showSalaryAdj, setShowSalaryAdj] = useState(false);
  const [payProofFile, setPayProofFile] = useState<File | null>(null);

  const filteredStaff = useMemo(() => {
    return (staffTracker.staff || []).filter((st: any) => {
      if (statusFilter === 'active' && !st.isActive) return false;
      if (statusFilter === 'inactive' && st.isActive) return false;
      if (roleFilter !== 'all' && String(st.roleTitle).toLowerCase() !== roleFilter.toLowerCase()) {
        return false;
      }
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = `${st.fullName} ${st.phone} ${st.roleTitle} ${st.email}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [staffTracker.staff, statusFilter, roleFilter, search]);

  const openAddStaff = () => {
    setEditingStaff(null);
    setStaffForm({
      propertyId: selectedProperty || properties[0]?._id || '',
      fullName: '',
      roleTitle: 'Housekeeper',
      phone: '',
      email: '',
      address: '',
      joiningDate: new Date().toISOString().slice(0, 10),
      salaryType: 'Monthly',
      monthlySalary: '',
      salaryDueDay: '5',
      defaultPaymentMethod: 'Cash',
      upiId: '',
      accountName: '',
      bankName: '',
      accountNumber: '',
      ifscCode: '',
      emergencyName: '',
      emergencyPhone: '',
      emergencyRelation: '',
      notes: '',
    });
    setPhotoFile(null);
    setDocFile(null);
    setShowOptionalBank(false);
    setFormOpen(true);
  };

  const openEditStaff = (st: any) => {
    setEditingStaff(st);
    setStaffForm({
      propertyId: String(st.propertyId?._id || st.propertyId || selectedProperty || ''),
      fullName: st.fullName || '',
      roleTitle: st.roleTitle || 'Housekeeper',
      phone: st.phone || '',
      email: st.email || '',
      address: st.address || '',
      joiningDate: st.joiningDate ? String(st.joiningDate).slice(0, 10) : '',
      salaryType: st.salaryType || 'Monthly',
      monthlySalary: String(st.monthlySalary || ''),
      salaryDueDay: String(st.salaryDueDay || 5),
      defaultPaymentMethod: st.defaultPaymentMethod || 'Cash',
      upiId: st.upiId || '',
      accountName: st.bankDetails?.accountName || '',
      bankName: st.bankDetails?.bankName || '',
      accountNumber: '',
      ifscCode: st.bankDetails?.ifscCode || '',
      emergencyName: st.emergencyContact?.name || '',
      emergencyPhone: st.emergencyContact?.phone || '',
      emergencyRelation: st.emergencyContact?.relation || '',
      notes: st.notes || '',
    });
    setPhotoFile(null);
    setDocFile(null);
    setShowOptionalBank(Boolean(st.upiId || st.bankDetails?.bankName || st.emergencyContact?.phone));
    setFormOpen(true);
  };

  const handleSaveStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffForm.propertyId || !staffForm.fullName.trim() || Number(staffForm.monthlySalary) <= 0) {
      onToast('PG property, staff name, and valid salary amount are required.');
      return;
    }

    setSaving(true);
    try {
      const payload: any = {
        propertyId: staffForm.propertyId,
        fullName: staffForm.fullName.trim(),
        roleTitle: staffForm.roleTitle,
        phone: staffForm.phone.trim(),
        email: staffForm.email.trim(),
        address: staffForm.address.trim(),
        joiningDate: staffForm.joiningDate || null,
        salaryType: staffForm.salaryType,
        monthlySalary: Number(staffForm.monthlySalary),
        salaryDueDay: Number(staffForm.salaryDueDay || 5),
        defaultPaymentMethod: staffForm.defaultPaymentMethod,
        upiId: staffForm.upiId.trim(),
        notes: staffForm.notes.trim(),
        emergencyContact: {
          name: staffForm.emergencyName.trim(),
          phone: staffForm.emergencyPhone.trim(),
          relation: staffForm.emergencyRelation.trim(),
        },
        bankDetails: {
          accountName: staffForm.accountName.trim(),
          bankName: staffForm.bankName.trim(),
          accountNumber: staffForm.accountNumber.trim() || undefined,
          ifscCode: staffForm.ifscCode.trim(),
        },
      };

      const fd = new FormData();
      fd.append('payload', JSON.stringify(payload));
      if (photoFile) fd.append('photo', photoFile);
      if (docFile) fd.append('document', docFile);

      if (editingStaff) {
        await expenseService.updateStaff(editingStaff._id, fd);
        onToast(`Updated ${staffForm.fullName}`);
      } else {
        await expenseService.createStaff(fd);
        onToast(`Added ${staffForm.fullName} to staff roster!`);
      }
      setFormOpen(false);
      await onReload();
    } catch (err) {
      onToast(extractErrorMessage(err, 'Could not save staff profile.'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStaffActive = async (st: any) => {
    try {
      await expenseService.updateStaff(st._id, { isActive: !st.isActive });
      onToast(`${st.fullName} ${st.isActive ? 'deactivated' : 'reactivated'}.`);
      await onReload();
    } catch (err) {
      onToast(extractErrorMessage(err, 'Could not change staff status.'));
    }
  };

  const handleOpenDetails = async (st: any) => {
    try {
      const res = await expenseService.getStaffDetails(st._id);
      setDetailData(res);
    } catch (err) {
      onToast(extractErrorMessage(err, 'Failed to load staff salary history.'));
    }
  };

  const handleGenerateDues = async () => {
    setSaving(true);
    try {
      const res = await expenseService.generateMonthlySalaryDues({
        month: filterMonth,
        propertyId: selectedProperty || undefined,
      });
      onToast(
        `Generated ${res.createdCount} salary dues (${res.skippedExistingCount} already existed).`
      );
      await onReload();
    } catch (err) {
      onToast(extractErrorMessage(err, 'Failed to generate salary dues.'));
    } finally {
      setSaving(false);
    }
  };

  const openPaySalary = (st: any) => {
    const rem = Number(st.remainingAmount ?? st.expectedSalary ?? st.monthlySalary ?? 0);
    setPayTarget(st);
    setPayForm({
      amount: String(rem > 0 ? rem : st.monthlySalary || 0),
      paymentMethod: st.upiId ? 'UPI' : st.defaultPaymentMethod || 'Cash',
      paymentReference: '',
      paymentDate: new Date().toISOString().slice(0, 10),
      daysWorked: String(st.salaryAdjustment?.daysWorked ?? 30),
      bonusAmount: String(st.salaryAdjustment?.bonusAmount ?? 0),
      advanceDeduction: String(st.salaryAdjustment?.advanceDeduction ?? 0),
      otherDeductions: String(st.salaryAdjustment?.otherDeductions ?? 0),
      adjustmentReason: st.salaryAdjustment?.adjustmentReason || '',
      isAdvance: false,
      notes: '',
    });
    setPayProofFile(null);
    setShowSalaryAdj(false);
  };

  const handleSubmitSalaryPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payTarget) return;
    const payAmt = Number(payForm.amount);
    if (!Number.isFinite(payAmt) || payAmt <= 0) {
      onToast('Enter a valid payable amount greater than ₹0.');
      return;
    }

    setSaving(true);
    try {
      if (payForm.paymentMethod === 'UPI' && !payForm.paymentReference.trim()) {
        // Real UPI Intent flow: create PENDING record, open app, then confirm UTR via modal!
        const res = await expenseService.initiateStaffSalaryUpi(payTarget._id, {
          month: filterMonth,
          amount: payAmt,
          ...(showSalaryAdj
            ? {
                daysWorked: Number(payForm.daysWorked || 30),
                bonusAmount: Number(payForm.bonusAmount || 0),
                advanceDeduction: Number(payForm.advanceDeduction || 0),
                otherDeductions: Number(payForm.otherDeductions || 0),
                adjustmentReason: payForm.adjustmentReason,
              }
            : {}),
          notes: payForm.notes,
        });

        setPayTarget(null);
        await onReload();
        launchUpiIntentUrl(res.upiUri);
        onLaunchUpi({
          paymentId: String(res.payment._id),
          amount: res.amount,
          payeeName: payTarget.fullName,
          payeeUpiId: res.payeeUpiId,
          upiUri: res.upiUri,
          transactionRef: res.transactionRef,
          title: `Salary (${filterMonth})`,
        });
        return;
      }

      const fd = new FormData();
      fd.append(
        'payload',
        JSON.stringify({
          month: filterMonth,
          amount: payAmt,
          paymentMethod: payForm.paymentMethod,
          paymentReference: payForm.paymentReference.trim(),
          paymentDate: payForm.paymentDate,
          isAdvance: payForm.isAdvance,
          notes: payForm.notes.trim(),
          ...(showSalaryAdj
            ? {
                daysWorked: Number(payForm.daysWorked || 30),
                bonusAmount: Number(payForm.bonusAmount || 0),
                advanceDeduction: Number(payForm.advanceDeduction || 0),
                otherDeductions: Number(payForm.otherDeductions || 0),
                adjustmentReason: payForm.adjustmentReason,
              }
            : {}),
          idempotencyKey: `staff-${payTarget._id}-${filterMonth}-${Date.now()}`,
        })
      );
      if (payProofFile) fd.append('proof', payProofFile);

      await expenseService.payStaffSalary(payTarget._id, fd);
      setPayTarget(null);
      onToast(`Recorded ${MONEY(payAmt)} salary payment to ${payTarget.fullName}!`);
      await onReload();
    } catch (err) {
      onToast(extractErrorMessage(err, 'Failed to process salary payment.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      {/* Payroll KPIs */}
      <div className="exp-kpi-grid">
        <div className="exp-kpi-card">
          <span className="exp-kpi-label">Active Staff</span>
          <strong className="exp-kpi-value">{staffTracker.summary?.totalStaffCount || 0}</strong>
          <span className="exp-kpi-sub">
            {staffTracker.summary?.inactiveStaffCount || 0} inactive
          </span>
        </div>
        <div className="exp-kpi-card">
          <span className="exp-kpi-label">Payroll ({filterMonth})</span>
          <strong className="exp-kpi-value">{MONEY(staffTracker.summary?.totalMonthlyPayroll)}</strong>
          <span className="exp-kpi-sub">Total due</span>
        </div>
        <div className="exp-kpi-card exp-kpi-card--paid">
          <span className="exp-kpi-label">Paid</span>
          <strong className="exp-kpi-value" style={{ color: '#15803d' }}>
            {MONEY(staffTracker.summary?.totalPaidThisMonth)}
          </strong>
          <span className="exp-kpi-sub">Confirmed payouts</span>
        </div>
        <div className="exp-kpi-card exp-kpi-card--pending">
          <span className="exp-kpi-label">Remaining</span>
          <strong className="exp-kpi-value" style={{ color: '#c2410c' }}>
            {MONEY(staffTracker.summary?.totalRemainingThisMonth)}
          </strong>
          <span className="exp-kpi-sub">
            {staffTracker.summary?.pendingUpiConfirmations
              ? `${staffTracker.summary.pendingUpiConfirmations} UPI awaiting UTR`
              : 'Unpaid salaries'}
          </span>
        </div>
      </div>

      {/* Filters & Toolbar */}
      <div className="exp-card">
        <div className="exp-filter-grid" style={{ marginBottom: '10px' }}>
          <div className="exp-field">
            <label>Search Staff</label>
            <input
              type="text"
              placeholder="Name, phone, email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="exp-field">
            <label>Role</label>
            <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
              <option value="all">All Roles</option>
              {STAFF_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div className="exp-field">
            <label>Employment Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
            >
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
              <option value="all">All Staff</option>
            </select>
          </div>
          <div className="exp-field" style={{ justifyContent: 'flex-end' }}>
            {canManage && (
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="exp-btn-secondary"
                  disabled={saving}
                  onClick={handleGenerateDues}
                >
                  <IonIcon icon={refreshOutline} /> Generate Dues
                </button>
                <button type="button" className="exp-btn-orange" onClick={openAddStaff}>
                  <IonIcon icon={addOutline} /> Add Staff
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Staff List */}
      {filteredStaff.length === 0 ? (
        <div className="exp-card" style={{ textAlign: 'center', padding: '26px 16px' }}>
          <IonIcon icon={peopleOutline} style={{ fontSize: '32px', color: '#326d75' }} />
          <h4 style={{ margin: '8px 0 4px' }}>No staff members match filters</h4>
          <p style={{ margin: 0, fontSize: '12.5px', color: '#64748b' }}>
            Add your housekeepers, cooks, wardens, guards, and maintenance staff with salary type & UPI ID.
          </p>
        </div>
      ) : (
        filteredStaff.map((st: any) => {
          const pillCls =
            st.paymentStatus === 'Paid'
              ? 'exp-status-pill--paid'
              : st.paymentStatus === 'Partially Paid'
              ? 'exp-status-pill--partial'
              : 'exp-status-pill--pending';
          const photoSrc = st.profilePhoto?.url?.startsWith('http')
            ? st.profilePhoto.url
            : st.profilePhoto?.filePath
            ? expenseService.getPrivateFileUrl(st.profilePhoto.filePath)
            : '';

          return (
            <div className="exp-list-card" key={st._id}>
              <div className="exp-list-card__top">
                <div className="exp-staff-header">
                  <div className="exp-staff-avatar" style={{ overflow: 'hidden' }}>
                    {photoSrc ? (
                      <img
                        src={photoSrc}
                        alt={st.fullName}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      (st.fullName || 'S')
                        .split(' ')
                        .map((w: string) => w[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()
                    )}
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: '14.5px' }}>{st.fullName}</strong>
                      <span className="exp-staff-role">{st.roleTitle}</span>
                      <span className="exp-staff-role">{st.salaryType || 'Monthly'}</span>
                      {!st.isActive && (
                        <span className="exp-status-pill" style={{ background: '#e2e8f0', color: '#475569' }}>
                          Inactive
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '3px' }}>
                      {st.propertyId?.name || 'PG Property'} • Due Day {st.salaryDueDay || 5}
                      {st.upiId ? ` • UPI: ${st.upiId}` : ''}
                    </div>
                    {st.phone && (
                      <div style={{ fontSize: '11.5px', color: '#326d75', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <IonIcon icon={callOutline} /> {st.phone}
                      </div>
                    )}
                  </div>
                </div>
                <span className={`exp-status-pill ${pillCls}`}>{st.paymentStatus}</span>
              </div>

              <div className="exp-amounts-strip">
                <div>
                  <span>Salary Due</span>
                  <strong>{MONEY(st.expectedSalary)}</strong>
                </div>
                <div>
                  <span>Paid</span>
                  <strong style={{ color: '#15803d' }}>{MONEY(st.paidAmount)}</strong>
                </div>
                <div>
                  <span>Remaining</span>
                  <strong style={{ color: Number(st.remainingAmount) > 0 ? '#c2410c' : '#15803d' }}>
                    {MONEY(st.remainingAmount)}
                  </strong>
                </div>
              </div>

              {st.pendingUpiCount > 0 && (
                <div style={{ fontSize: '11px', color: '#4338ca', marginBottom: '8px', fontWeight: 700 }}>
                  ⏳ {st.pendingUpiCount} UPI transfer awaiting UTR confirmation (see Payments tab)
                </div>
              )}

              {Array.isArray(st.payments) && st.payments.length > 0 && (
                <div
                  style={{
                    background: '#f8faf9',
                    border: '1px solid #e5ecea',
                    borderRadius: '10px',
                    padding: '7px 9px',
                    marginBottom: '8px',
                  }}
                >
                  <div style={{ fontSize: '10px', fontWeight: 800, color: '#326d75', textTransform: 'uppercase', marginBottom: '4px' }}>
                    Payment Instalments ({filterMonth})
                  </div>
                  {st.payments.map((p: any, idx: number) => (
                    <div
                      key={p._id || idx}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '11.5px',
                        color: '#334155',
                        padding: '2px 0',
                      }}
                    >
                      <span>
                        <strong>#{st.payments.length - idx}</strong> {MONEY(p.amount)} • {p.paymentMethod} •{' '}
                        {new Date(p.paymentDate).toLocaleDateString('en-IN')}
                        {p.paymentReference ? ` (${p.paymentReference})` : ''}
                      </span>
                      <span
                        style={{
                          fontWeight: 800,
                          fontSize: '10px',
                          color:
                            p.paymentStatus === 'PENDING'
                              ? '#4338ca'
                              : p.paymentStatus === 'FAILED'
                              ? '#b91c1c'
                              : '#15803d',
                        }}
                      >
                        {p.paymentStatus || 'CONFIRMED'}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="exp-actions-row">
                {canManage && st.isActive && Number(st.remainingAmount) > 0 && (
                  <button
                    type="button"
                    className="exp-btn-orange"
                    onClick={() => openPaySalary(st)}
                  >
                    <IonIcon icon={st.upiId ? flashOutline : cashOutline} /> Pay Salary
                  </button>
                )}
                <button
                  type="button"
                  className="exp-btn-secondary"
                  onClick={() => handleOpenDetails(st)}
                >
                  <IonIcon icon={timeOutline} /> Profile & History
                </button>
                {canManage && (
                  <>
                    <button
                      type="button"
                      className="exp-btn-secondary"
                      onClick={() => openEditStaff(st)}
                    >
                      <IonIcon icon={createOutline} /> Edit
                    </button>
                    <button
                      type="button"
                      className="exp-btn-secondary"
                      onClick={() => handleToggleStaffActive(st)}
                    >
                      {st.isActive ? 'Deactivate' : 'Reactivate'}
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })
      )}

      {/* ADD / EDIT STAFF MODAL */}
      <IonModal isOpen={formOpen} onDidDismiss={() => setFormOpen(false)}>
        <div className="exp-modal-sheet">
          <div className="exp-modal-header">
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}>
              {editingStaff ? `Edit Staff: ${editingStaff.fullName}` : 'Add Staff Member'}
            </h3>
            <button type="button" className="exp-btn-secondary" onClick={() => setFormOpen(false)}>
              <IonIcon icon={closeOutline} />
            </button>
          </div>
          <form onSubmit={handleSaveStaff}>
            <div className="exp-filter-grid" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', marginBottom: '10px' }}>
              <div className="exp-field">
                <label>Assigned PG *</label>
                <select
                  required
                  value={staffForm.propertyId}
                  onChange={(e) => setStaffForm({ ...staffForm, propertyId: e.target.value })}
                >
                  <option value="">Select PG</option>
                  {properties.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="exp-field">
                <label>Full Name *</label>
                <input
                  required
                  type="text"
                  placeholder="e.g. Sunita Devi"
                  value={staffForm.fullName}
                  onChange={(e) => setStaffForm({ ...staffForm, fullName: e.target.value })}
                />
              </div>
              <div className="exp-field">
                <label>Role / Designation *</label>
                <select
                  value={staffForm.roleTitle}
                  onChange={(e) => setStaffForm({ ...staffForm, roleTitle: e.target.value })}
                >
                  {STAFF_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div className="exp-field">
                <label>Contact Phone</label>
                <input
                  type="tel"
                  placeholder="10-digit mobile"
                  value={staffForm.phone}
                  onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })}
                />
              </div>
              <div className="exp-field">
                <label>Salary Type *</label>
                <select
                  value={staffForm.salaryType}
                  onChange={(e) =>
                    setStaffForm({ ...staffForm, salaryType: e.target.value as any })
                  }
                >
                  <option value="Monthly">Monthly Salary</option>
                  <option value="Daily">Daily Wage</option>
                  <option value="Custom">Custom Schedule</option>
                </select>
              </div>
              <div className="exp-field">
                <label>
                  {staffForm.salaryType === 'Daily' ? 'Daily Rate (₹) *' : 'Salary Amount (₹) *'}
                </label>
                <input
                  required
                  type="number"
                  min="1"
                  value={staffForm.monthlySalary}
                  onChange={(e) => setStaffForm({ ...staffForm, monthlySalary: e.target.value })}
                />
              </div>
              <div className="exp-field">
                <label>Salary Payment Day (1-31)</label>
                <input
                  type="number"
                  min="1"
                  max="31"
                  value={staffForm.salaryDueDay}
                  onChange={(e) => setStaffForm({ ...staffForm, salaryDueDay: e.target.value })}
                />
              </div>
              <div className="exp-field">
                <label>Default Payment Mode</label>
                <select
                  value={staffForm.defaultPaymentMethod}
                  onChange={(e) =>
                    setStaffForm({ ...staffForm, defaultPaymentMethod: e.target.value as any })
                  }
                >
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
              </div>
              <div className="exp-field">
                <label>Joining Date</label>
                <input
                  type="date"
                  value={staffForm.joiningDate}
                  onChange={(e) => setStaffForm({ ...staffForm, joiningDate: e.target.value })}
                />
              </div>
              <div className="exp-field">
                <label>Email (Optional)</label>
                <input
                  type="email"
                  value={staffForm.email}
                  onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
                />
              </div>
            </div>

            <div className="exp-field" style={{ marginBottom: '10px' }}>
              <label>Address (Optional)</label>
              <input
                type="text"
                value={staffForm.address}
                onChange={(e) => setStaffForm({ ...staffForm, address: e.target.value })}
              />
            </div>

            <div className="exp-filter-grid" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', marginBottom: '10px' }}>
              <div className="exp-field">
                <label>Profile Photo (Optional)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
                />
              </div>
              <div className="exp-field">
                <label>ID / Agreement Document (Optional)</label>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                />
              </div>
            </div>

            <button
              type="button"
              className="exp-optional-toggle"
              style={{ marginBottom: '10px' }}
              onClick={() => setShowOptionalBank(!showOptionalBank)}
            >
              {showOptionalBank ? '− Hide UPI, Bank & Emergency Contact' : '+ Add UPI ID, Bank Details & Emergency Contact'}
            </button>

            {showOptionalBank && (
              <div className="exp-card" style={{ background: '#f8faf9', marginBottom: '10px' }}>
                <div className="exp-filter-grid" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
                  <div className="exp-field">
                    <label>Staff UPI ID</label>
                    <input
                      type="text"
                      placeholder="name@okicici"
                      value={staffForm.upiId}
                      onChange={(e) => setStaffForm({ ...staffForm, upiId: e.target.value })}
                    />
                  </div>
                  <div className="exp-field">
                    <label>Account Holder Name</label>
                    <input
                      type="text"
                      value={staffForm.accountName}
                      onChange={(e) => setStaffForm({ ...staffForm, accountName: e.target.value })}
                    />
                  </div>
                  <div className="exp-field">
                    <label>Bank Name</label>
                    <input
                      type="text"
                      value={staffForm.bankName}
                      onChange={(e) => setStaffForm({ ...staffForm, bankName: e.target.value })}
                    />
                  </div>
                  <div className="exp-field">
                    <label>
                      Bank Account No {editingStaff?.bankDetails?.accountNumberMasked ? `(${editingStaff.bankDetails.accountNumberMasked})` : ''}
                    </label>
                    <input
                      type="password"
                      placeholder="9-18 digits (encrypted)"
                      value={staffForm.accountNumber}
                      onChange={(e) => setStaffForm({ ...staffForm, accountNumber: e.target.value })}
                    />
                  </div>
                  <div className="exp-field">
                    <label>IFSC Code</label>
                    <input
                      type="text"
                      placeholder="HDFC0001234"
                      value={staffForm.ifscCode}
                      onChange={(e) => setStaffForm({ ...staffForm, ifscCode: e.target.value.toUpperCase() })}
                    />
                  </div>
                  <div className="exp-field">
                    <label>Emergency Contact Name</label>
                    <input
                      type="text"
                      value={staffForm.emergencyName}
                      onChange={(e) => setStaffForm({ ...staffForm, emergencyName: e.target.value })}
                    />
                  </div>
                  <div className="exp-field">
                    <label>Emergency Phone</label>
                    <input
                      type="tel"
                      value={staffForm.emergencyPhone}
                      onChange={(e) => setStaffForm({ ...staffForm, emergencyPhone: e.target.value })}
                    />
                  </div>
                  <div className="exp-field">
                    <label>Relation</label>
                    <input
                      type="text"
                      placeholder="Spouse / Brother"
                      value={staffForm.emergencyRelation}
                      onChange={(e) => setStaffForm({ ...staffForm, emergencyRelation: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="exp-field" style={{ marginBottom: '10px' }}>
              <label>Notes</label>
              <input
                type="text"
                placeholder="Shift timing, responsibilities..."
                value={staffForm.notes}
                onChange={(e) => setStaffForm({ ...staffForm, notes: e.target.value })}
              />
            </div>

            <div className="exp-modal-footer-sticky">
              <button type="submit" className="exp-btn-primary" disabled={saving}>
                {saving ? 'Saving...' : editingStaff ? 'Update Staff Details' : 'Save Staff Details'}
              </button>
            </div>
          </form>
        </div>
      </IonModal>

      {/* PAY SALARY MODAL */}
      <IonModal isOpen={Boolean(payTarget)} onDidDismiss={() => setPayTarget(null)}>
        {payTarget && (
          <div className="exp-modal-sheet">
            <div className="exp-modal-header">
              <div>
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}>
                  Pay Salary • {payTarget.fullName}
                </h3>
                <p style={{ margin: '2px 0 0', fontSize: '11.5px', color: '#64748b' }}>
                  {payTarget.roleTitle} • {filterMonth} • Remaining: {MONEY(payTarget.remainingAmount)}
                </p>
              </div>
              <button type="button" className="exp-btn-secondary" onClick={() => setPayTarget(null)}>
                <IonIcon icon={closeOutline} />
              </button>
            </div>

            <form onSubmit={handleSubmitSalaryPayment}>
              <PartialPaymentSummary
                totalAmount={Number(payTarget.expectedSalary || payTarget.monthlySalary || 0)}
                paidSoFar={Number(payTarget.paidAmount || 0)}
                payingNow={Number(payForm.amount || 0)}
                previousPayments={payTarget.payments || []}
                totalLabel="Salary Due"
              />
              {Number(payTarget.remainingAmount || 0) > 0 && (
                <div style={{ display: 'flex', gap: '6px', marginBottom: '10px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="exp-quick-chip"
                    onClick={() =>
                      setPayForm({
                        ...payForm,
                        amount: String(Math.round(Number(payTarget.remainingAmount) / 2)),
                      })
                    }
                  >
                    Half ({MONEY(Math.round(Number(payTarget.remainingAmount) / 2))})
                  </button>
                  <button
                    type="button"
                    className="exp-quick-chip"
                    onClick={() =>
                      setPayForm({ ...payForm, amount: String(payTarget.remainingAmount) })
                    }
                  >
                    Full Remaining ({MONEY(payTarget.remainingAmount)})
                  </button>
                </div>
              )}
              <div className="exp-filter-grid" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', marginBottom: '10px' }}>
                <div className="exp-field">
                  <label>Payable Amount (₹) *</label>
                  <input
                    required
                    type="number"
                    min="1"
                    step="0.01"
                    value={payForm.amount}
                    onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
                  />
                </div>
                <div className="exp-field">
                  <label>Payment Method *</label>
                  <select
                    value={payForm.paymentMethod}
                    onChange={(e) =>
                      setPayForm({ ...payForm, paymentMethod: e.target.value as PaymentMethod })
                    }
                  >
                    <option value="UPI">UPI (Open UPI App Intent)</option>
                    <option value="Cash">Cash</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Card">Card</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="exp-field">
                  <label>Payment Date</label>
                  <input
                    type="date"
                    value={payForm.paymentDate}
                    onChange={(e) => setPayForm({ ...payForm, paymentDate: e.target.value })}
                  />
                </div>
                <div className="exp-field">
                  <label>
                    {payForm.paymentMethod === 'UPI' ? 'Manual UTR (Optional - leave blank to open UPI app)' : 'Transaction / Receipt Ref'}
                  </label>
                  <input
                    type="text"
                    placeholder="Optional UTR / Cheque / Cash Voucher"
                    value={payForm.paymentReference}
                    onChange={(e) => setPayForm({ ...payForm, paymentReference: e.target.value })}
                  />
                </div>
              </div>

              {payForm.paymentMethod === 'UPI' && !payTarget.upiId && (
                <div style={{ background: '#fee2e2', color: '#991b1b', borderRadius: '10px', padding: '8px 10px', fontSize: '12px', marginBottom: '10px' }}>
                  No UPI ID saved for {payTarget.fullName}. Edit their staff profile to add a UPI ID, or select Cash/Bank Transfer.
                </div>
              )}

              <button
                type="button"
                className="exp-optional-toggle"
                style={{ marginBottom: '10px' }}
                onClick={() => setShowSalaryAdj(!showSalaryAdj)}
              >
                {showSalaryAdj ? '− Hide Bonus / Advance / Daily Adjustments' : '+ Adjust Days Worked, Bonus, Advance or Deductions'}
              </button>

              {showSalaryAdj && (
                <div className="exp-card" style={{ background: '#f8faf9', marginBottom: '10px' }}>
                  <div className="exp-filter-grid" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
                    {payTarget.salaryType === 'Daily' && (
                      <div className="exp-field">
                        <label>Days Worked</label>
                        <input
                          type="number"
                          min="0"
                          max="31"
                          value={payForm.daysWorked}
                          onChange={(e) => setPayForm({ ...payForm, daysWorked: e.target.value })}
                        />
                      </div>
                    )}
                    <div className="exp-field">
                      <label>Bonus (₹)</label>
                      <input
                        type="number"
                        min="0"
                        value={payForm.bonusAmount}
                        onChange={(e) => setPayForm({ ...payForm, bonusAmount: e.target.value })}
                      />
                    </div>
                    <div className="exp-field">
                      <label>Advance Deduction (₹)</label>
                      <input
                        type="number"
                        min="0"
                        value={payForm.advanceDeduction}
                        onChange={(e) => setPayForm({ ...payForm, advanceDeduction: e.target.value })}
                      />
                    </div>
                    <div className="exp-field">
                      <label>Other Deductions (₹)</label>
                      <input
                        type="number"
                        min="0"
                        value={payForm.otherDeductions}
                        onChange={(e) => setPayForm({ ...payForm, otherDeductions: e.target.value })}
                      />
                    </div>
                    <div className="exp-field" style={{ gridColumn: '1 / -1' }}>
                      <label>Adjustment Reason</label>
                      <input
                        type="text"
                        placeholder="e.g. Festival bonus or 2 days unpaid leave"
                        value={payForm.adjustmentReason}
                        onChange={(e) => setPayForm({ ...payForm, adjustmentReason: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="exp-toggle-row" style={{ marginBottom: '8px' }}>
                <span style={{ fontSize: '12.5px', fontWeight: 700 }}>Mark as Salary Advance</span>
                <input
                  type="checkbox"
                  checked={payForm.isAdvance}
                  onChange={(e) => setPayForm({ ...payForm, isAdvance: e.target.checked })}
                />
              </div>

              {payForm.paymentMethod !== 'UPI' && (
                <div className="exp-field" style={{ marginBottom: '10px' }}>
                  <label>Receipt / Acknowledgment Proof (Optional)</label>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={(e) => setPayProofFile(e.target.files?.[0] || null)}
                  />
                </div>
              )}

              <div className="exp-field" style={{ marginBottom: '14px' }}>
                <label>Notes</label>
                <input
                  type="text"
                  placeholder="Optional payment note"
                  value={payForm.notes}
                  onChange={(e) => setPayForm({ ...payForm, notes: e.target.value })}
                />
              </div>

              <div className="exp-modal-footer-sticky">
                <button
                  type="submit"
                  className="exp-btn-primary"
                  disabled={saving || (payForm.paymentMethod === 'UPI' && !payForm.paymentReference.trim() && !payTarget.upiId)}
                >
                  {saving
                    ? 'Processing...'
                    : payForm.paymentMethod === 'UPI' && !payForm.paymentReference.trim()
                    ? `Open UPI App (${payTarget.upiId || 'No UPI'})`
                    : `Record ${MONEY(Number(payForm.amount || 0))} Salary Payment`}
                </button>
              </div>
            </form>
          </div>
        )}
      </IonModal>

      {/* STAFF PROFILE & COMPLETE HISTORY MODAL */}
      <IonModal isOpen={Boolean(detailData)} onDidDismiss={() => setDetailData(null)}>
        {detailData && (
          <div className="exp-modal-sheet">
            <div className="exp-modal-header">
              <div>
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}>
                  {detailData.staff?.fullName} • Profile & Payroll
                </h3>
                <p style={{ margin: '2px 0 0', fontSize: '11.5px', color: '#64748b' }}>
                  {detailData.staff?.roleTitle} • {detailData.staff?.propertyId?.name} • Lifetime Paid: {MONEY(detailData.totalPaidLifetime)}
                </p>
              </div>
              <button type="button" className="exp-btn-secondary" onClick={() => setDetailData(null)}>
                <IonIcon icon={closeOutline} />
              </button>
            </div>

            <div className="exp-card" style={{ background: '#f8faf9' }}>
              <div style={{ fontSize: '12px', lineHeight: 1.6 }}>
                <div><strong>Salary Type:</strong> {detailData.staff?.salaryType} ({MONEY(detailData.staff?.monthlySalary)})</div>
                {detailData.staff?.upiId && <div><strong>UPI ID:</strong> {detailData.staff.upiId}</div>}
                {detailData.staff?.bankDetails?.accountNumberMasked && (
                  <div>
                    <strong>Bank:</strong> {detailData.staff.bankDetails.bankName} ({detailData.staff.bankDetails.accountNumberMasked} • {detailData.staff.bankDetails.ifscCode})
                  </div>
                )}
                {detailData.staff?.emergencyContact?.phone && (
                  <div>
                    <strong>Emergency:</strong> {detailData.staff.emergencyContact.name} ({detailData.staff.emergencyContact.phone})
                  </div>
                )}
                {detailData.staff?.documents?.length > 0 && (
                  <div style={{ marginTop: '6px' }}>
                    <strong>Documents:</strong>{' '}
                    {detailData.staff.documents.map((d: any, i: number) => (
                      <a
                        key={i}
                        href={d.cloudinaryUrl?.startsWith('http') ? d.cloudinaryUrl : expenseService.getPrivateFileUrl(d.filePath)}
                        target="_blank"
                        rel="noreferrer"
                        style={{ color: '#326d75', marginRight: '8px', fontWeight: 700 }}
                      >
                        <IonIcon icon={documentAttachOutline} /> {d.originalFileName}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <h4 style={{ margin: '12px 0 8px', fontSize: '13.5px', fontWeight: 800 }}>
              Payment History ({detailData.payments?.length || 0})
            </h4>
            {(detailData.payments || []).length === 0 ? (
              <p style={{ fontSize: '12.5px', color: '#64748b' }}>No salary payments recorded yet.</p>
            ) : (
              detailData.payments.map((p: any) => (
                <div key={p._id} className="exp-list-card">
                  <div className="exp-list-card__top">
                    <div>
                      <strong style={{ fontSize: '13.5px' }}>{MONEY(p.amount)}</strong>{' '}
                      <span className="exp-staff-role">{p.paymentMethod}</span>
                      <div style={{ fontSize: '11px', color: '#64748b', marginTop: '3px' }}>
                        {new Date(p.paymentDate).toLocaleDateString('en-IN')} • {p.paymentReference || p.upiTransactionRef || 'No Ref'}
                      </div>
                      {p.notes && <div style={{ fontSize: '11px', color: '#475569' }}>{p.notes}</div>}
                    </div>
                    <span
                      className={`exp-status-pill ${
                        p.paymentStatus === 'PENDING'
                          ? 'exp-badge-upi'
                          : p.paymentStatus === 'FAILED'
                          ? 'exp-badge-overdue'
                          : 'exp-status-pill--paid'
                      }`}
                    >
                      {p.paymentStatus || 'CONFIRMED'}
                    </span>
                  </div>
                  {p.paymentStatus === 'PENDING' && p.upiUri && (
                    <div className="exp-actions-row">
                      <button
                        type="button"
                        className="exp-btn-orange"
                        onClick={() => {
                          setDetailData(null);
                          onLaunchUpi({
                            paymentId: String(p._id),
                            amount: p.amount,
                            payeeName: detailData.staff?.fullName,
                            payeeUpiId: p.payeeUpiIdSnapshot || detailData.staff?.upiId,
                            upiUri: p.upiUri,
                            transactionRef: p.upiTransactionRef || '',
                            title: 'Staff Salary',
                          });
                        }}
                      >
                        <IonIcon icon={checkmarkCircleOutline} /> Confirm UTR / Fail
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </IonModal>
    </div>
  );
};
