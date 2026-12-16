import React, { useState } from 'react';
import { IonIcon, IonModal } from '@ionic/react';
import {
  addOutline,
  buildOutline,
  callOutline,
  cashOutline,
  checkmarkCircleOutline,
  closeOutline,
  createOutline,
  documentAttachOutline,
  flashOutline,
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

interface Props {
  properties: any[];
  selectedProperty: string;
  canManage: boolean;
  providerData: { serviceCategories: string[]; summary: any; providers: any[] };
  onReload: () => Promise<void>;
  onToast: (msg: string) => void;
  onLaunchUpi: (prompt: PendingUpiPrompt) => void;
}

export const ExpenseProvidersTab: React.FC<Props> = ({
  properties,
  selectedProperty,
  canManage,
  providerData,
  onReload,
  onToast,
  onLaunchUpi,
}) => {
  const [catFilter, setCatFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'active' | 'inactive' | 'all'>('active');
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);

  // Add/Edit Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingProv, setEditingProv] = useState<any>(null);
  const [useCustomCat, setUseCustomCat] = useState(false);
  const [provForm, setProvForm] = useState({
    propertyId: '',
    providerName: '',
    companyName: '',
    phone: '',
    email: '',
    serviceCategoryName: 'Housekeeping',
    customCategoryName: '',
    address: '',
    agreedAmount: '',
    paymentFrequency: 'Monthly',
    paymentDueDay: '5',
    upiId: '',
    accountName: '',
    bankName: '',
    accountNumber: '',
    ifscCode: '',
    notes: '',
  });
  const [docFile, setDocFile] = useState<File | null>(null);

  // Details Modal
  const [detailData, setDetailData] = useState<any>(null);

  // Pay Provider Modal
  const [payTarget, setPayTarget] = useState<any>(null);
  const [payForm, setPayForm] = useState({
    title: '',
    totalBillAmount: '',
    amount: '',
    paymentMethod: 'Cash' as PaymentMethod,
    paymentReference: '',
    paymentDate: new Date().toISOString().slice(0, 10),
    billingPeriod: new Date().toISOString().slice(0, 7),
    notes: '',
  });
  const [payProof, setPayProof] = useState<File | null>(null);

  const providers = (providerData.providers || []).filter((p: any) => {
    if (statusFilter === 'active' && !p.isActive) return false;
    if (statusFilter === 'inactive' && p.isActive) return false;
    if (catFilter !== 'all' && p.serviceCategoryName !== catFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const hay = `${p.providerName} ${p.companyName} ${p.serviceCategoryName} ${p.phone}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const openAdd = () => {
    setEditingProv(null);
    setUseCustomCat(false);
    setProvForm({
      propertyId: selectedProperty || properties[0]?._id || '',
      providerName: '',
      companyName: '',
      phone: '',
      email: '',
      serviceCategoryName: providerData.serviceCategories[0] || 'Housekeeping',
      customCategoryName: '',
      address: '',
      agreedAmount: '',
      paymentFrequency: 'Monthly',
      paymentDueDay: '5',
      upiId: '',
      accountName: '',
      bankName: '',
      accountNumber: '',
      ifscCode: '',
      notes: '',
    });
    setDocFile(null);
    setFormOpen(true);
  };

  const openEdit = (p: any) => {
    setEditingProv(p);
    setUseCustomCat(false);
    setProvForm({
      propertyId: String(p.propertyId?._id || p.propertyId || selectedProperty || ''),
      providerName: p.providerName || '',
      companyName: p.companyName || '',
      phone: p.phone || '',
      email: p.email || '',
      serviceCategoryName: p.serviceCategoryName || 'Housekeeping',
      customCategoryName: '',
      address: p.address || '',
      agreedAmount: String(p.agreedAmount || ''),
      paymentFrequency: p.paymentFrequency || 'Monthly',
      paymentDueDay: String(p.paymentDueDay || ''),
      upiId: p.upiId || '',
      accountName: p.bankDetails?.accountName || '',
      bankName: p.bankDetails?.bankName || '',
      accountNumber: '',
      ifscCode: p.bankDetails?.ifscCode || '',
      notes: p.notes || '',
    });
    setDocFile(null);
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const chosenCat = useCustomCat
      ? provForm.customCategoryName.trim()
      : provForm.serviceCategoryName;
    if (!provForm.propertyId || !provForm.providerName.trim() || !provForm.phone.trim() || !chosenCat) {
      onToast('PG property, provider name, phone, and service category are required.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        propertyId: provForm.propertyId,
        providerName: provForm.providerName.trim(),
        companyName: provForm.companyName.trim(),
        phone: provForm.phone.trim(),
        email: provForm.email.trim(),
        serviceCategoryName: chosenCat,
        address: provForm.address.trim(),
        agreedAmount: Number(provForm.agreedAmount || 0),
        paymentFrequency: provForm.paymentFrequency,
        paymentDueDay: provForm.paymentDueDay ? Number(provForm.paymentDueDay) : null,
        upiId: provForm.upiId.trim(),
        notes: provForm.notes.trim(),
        bankDetails: {
          accountName: provForm.accountName.trim(),
          bankName: provForm.bankName.trim(),
          accountNumber: provForm.accountNumber.trim() || undefined,
          ifscCode: provForm.ifscCode.trim(),
        },
      };

      const fd = new FormData();
      fd.append('payload', JSON.stringify(payload));
      if (docFile) fd.append('document', docFile);

      if (editingProv) {
        await expenseService.updateServiceProvider(editingProv._id, fd);
        onToast(`Updated service provider ${provForm.providerName}`);
      } else {
        await expenseService.createServiceProvider(fd);
        onToast(`Added service provider ${provForm.providerName}`);
      }
      setFormOpen(false);
      await onReload();
    } catch (err) {
      onToast(extractErrorMessage(err, 'Failed to save service provider.'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (p: any) => {
    try {
      await expenseService.updateServiceProvider(p._id, { isActive: !p.isActive });
      onToast(`${p.providerName} ${p.isActive ? 'deactivated' : 'reactivated'}.`);
      await onReload();
    } catch (err) {
      onToast(extractErrorMessage(err, 'Could not update provider status.'));
    }
  };

  const openDetails = async (p: any) => {
    try {
      const res = await expenseService.getServiceProviderDetails(p._id);
      setDetailData(res);
    } catch (err) {
      onToast(extractErrorMessage(err, 'Failed to load provider details.'));
    }
  };

  const openPay = (p: any) => {
    const amt = Number(p.pendingAmount > 0 ? p.pendingAmount : p.agreedAmount || 0);
    setPayTarget(p);
    setPayForm({
      title: `${p.serviceCategoryName} - ${p.providerName}`,
      totalBillAmount: String(amt || ''),
      amount: String(amt || ''),
      paymentMethod: p.upiId ? 'UPI' : 'Cash',
      paymentReference: '',
      paymentDate: new Date().toISOString().slice(0, 10),
      billingPeriod: new Date().toISOString().slice(0, 7),
      notes: '',
    });
    setPayProof(null);
  };

  const handleSubmitPay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payTarget) return;
    const payAmt = Number(payForm.amount);
    const totalAmt = Number(payForm.totalBillAmount || payAmt);
    if (!Number.isFinite(payAmt) || payAmt <= 0 || totalAmt < payAmt) {
      onToast('Valid payable amount required (must not exceed total bill amount).');
      return;
    }

    setSaving(true);
    try {
      if (payForm.paymentMethod === 'UPI' && !payForm.paymentReference.trim()) {
        const res = await expenseService.initiateServiceProviderUpi(payTarget._id, {
          expenseId: payTarget.openExpenseId || undefined,
          totalBillAmount: totalAmt,
          amount: payAmt,
          title: payForm.title,
          billingPeriod: payForm.billingPeriod,
          notes: payForm.notes,
        });
        setPayTarget(null);
        await onReload();
        launchUpiIntentUrl(res.upiUri);
        onLaunchUpi({
          paymentId: String(res.payment._id),
          amount: res.amount,
          payeeName: payTarget.providerName,
          payeeUpiId: res.payeeUpiId,
          upiUri: res.upiUri,
          transactionRef: res.transactionRef,
          title: payForm.title,
        });
        return;
      }

      const fd = new FormData();
      fd.append(
        'payload',
        JSON.stringify({
          expenseId: payTarget.openExpenseId || undefined,
          totalBillAmount: totalAmt,
          amount: payAmt,
          title: payForm.title,
          billingPeriod: payForm.billingPeriod,
          paymentMethod: payForm.paymentMethod,
          paymentReference: payForm.paymentReference.trim(),
          paymentDate: payForm.paymentDate,
          notes: payForm.notes.trim(),
          idempotencyKey: `prov-${payTarget._id}-${Date.now()}`,
        })
      );
      if (payProof) fd.append('proof', payProof);

      await expenseService.payServiceProvider(payTarget._id, fd);
      setPayTarget(null);
      onToast(`Recorded ${MONEY(payAmt)} payment to ${payTarget.providerName}`);
      await onReload();
    } catch (err) {
      onToast(extractErrorMessage(err, 'Failed to record provider payment.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="exp-kpi-grid">
        <div className="exp-kpi-card">
          <span className="exp-kpi-label">Active Providers</span>
          <strong className="exp-kpi-value">{providerData.summary?.activeCount || 0}</strong>
          <span className="exp-kpi-sub">Vendors & contractors</span>
        </div>
        <div className="exp-kpi-card exp-kpi-card--paid">
          <span className="exp-kpi-label">Paid This Month</span>
          <strong className="exp-kpi-value" style={{ color: '#15803d' }}>
            {MONEY(providerData.summary?.totalPaidThisMonth)}
          </strong>
          <span className="exp-kpi-sub">Confirmed payouts</span>
        </div>
        <div className="exp-kpi-card exp-kpi-card--pending">
          <span className="exp-kpi-label">Pending Payables</span>
          <strong className="exp-kpi-value" style={{ color: '#c2410c' }}>
            {MONEY(providerData.summary?.totalPendingPayables)}
          </strong>
          <span className="exp-kpi-sub">Open provider bills</span>
        </div>
      </div>

      <div className="exp-card">
        <div className="exp-filter-grid">
          <div className="exp-field">
            <label>Search Providers</label>
            <input
              type="text"
              placeholder="Name, company, phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="exp-field">
            <label>Service Category</label>
            <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
              <option value="all">All Service Types</option>
              {(providerData.serviceCategories || []).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="exp-field">
            <label>Status</label>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as any)}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="all">All</option>
            </select>
          </div>
          <div className="exp-field" style={{ justifyContent: 'flex-end' }}>
            {canManage && (
              <button type="button" className="exp-btn-orange" onClick={openAdd}>
                <IonIcon icon={addOutline} /> Add Provider
              </button>
            )}
          </div>
        </div>
      </div>

      {providers.length === 0 ? (
        <div className="exp-card" style={{ textAlign: 'center', padding: '26px 16px' }}>
          <IonIcon icon={buildOutline} style={{ fontSize: '32px', color: '#326d75' }} />
          <h4 style={{ margin: '8px 0 4px' }}>No service providers added yet</h4>
          <p style={{ margin: 0, fontSize: '12.5px', color: '#64748b' }}>
            Add housekeeping agencies, plumbers, electricians, pest control, water tankers & internet providers.
          </p>
        </div>
      ) : (
        providers.map((p: any) => (
          <div className="exp-list-card" key={p._id}>
            <div className="exp-list-card__top">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: '14.5px' }}>{p.providerName}</strong>
                  {p.companyName && (
                    <span style={{ fontSize: '12px', color: '#64748b' }}>({p.companyName})</span>
                  )}
                  <span className="exp-staff-role">{p.serviceCategoryName}</span>
                </div>
                <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '3px' }}>
                  {p.propertyId?.name || 'PG Property'} • {p.paymentFrequency}
                  {p.paymentDueDay ? ` (Due Day ${p.paymentDueDay})` : ''}
                  {p.upiId ? ` • UPI: ${p.upiId}` : ''}
                </div>
                <div style={{ fontSize: '11.5px', color: '#326d75', marginTop: '2px' }}>
                  <IonIcon icon={callOutline} /> {p.phone}
                </div>
              </div>
              <span
                className={`exp-status-pill ${
                  p.isActive ? 'exp-status-pill--paid' : ''
                }`}
                style={!p.isActive ? { background: '#e2e8f0', color: '#475569' } : undefined}
              >
                {p.isActive ? 'Active' : 'Inactive'}
              </span>
            </div>

            <div className="exp-amounts-strip">
              <div>
                <span>Agreed Rate</span>
                <strong>{MONEY(p.agreedAmount)}</strong>
              </div>
              <div>
                <span>Paid This Month</span>
                <strong style={{ color: '#15803d' }}>{MONEY(p.paidThisMonth)}</strong>
              </div>
              <div>
                <span>Open Balance</span>
                <strong style={{ color: Number(p.pendingAmount) > 0 ? '#c2410c' : '#15803d' }}>
                  {MONEY(p.pendingAmount)}
                </strong>
              </div>
            </div>

            <div className="exp-actions-row">
              {canManage && p.isActive && (
                <button type="button" className="exp-btn-orange" onClick={() => openPay(p)}>
                  <IonIcon icon={p.upiId ? flashOutline : cashOutline} /> Pay Provider
                </button>
              )}
              <button type="button" className="exp-btn-secondary" onClick={() => openDetails(p)}>
                <IonIcon icon={timeOutline} /> History
              </button>
              {canManage && (
                <>
                  <button type="button" className="exp-btn-secondary" onClick={() => openEdit(p)}>
                    <IonIcon icon={createOutline} /> Edit
                  </button>
                  <button
                    type="button"
                    className="exp-btn-secondary"
                    onClick={() => handleToggleActive(p)}
                  >
                    {p.isActive ? 'Deactivate' : 'Reactivate'}
                  </button>
                </>
              )}
            </div>
          </div>
        ))
      )}

      {/* ADD / EDIT PROVIDER MODAL */}
      <IonModal isOpen={formOpen} onDidDismiss={() => setFormOpen(false)}>
        <div className="exp-modal-sheet">
          <div className="exp-modal-header">
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}>
              {editingProv ? `Edit ${editingProv.providerName}` : 'Add Service Provider'}
            </h3>
            <button type="button" className="exp-btn-secondary" onClick={() => setFormOpen(false)}>
              <IonIcon icon={closeOutline} />
            </button>
          </div>
          <form onSubmit={handleSave}>
            <div className="exp-filter-grid" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', marginBottom: '10px' }}>
              <div className="exp-field">
                <label>Assigned PG *</label>
                <select
                  required
                  value={provForm.propertyId}
                  onChange={(e) => setProvForm({ ...provForm, propertyId: e.target.value })}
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
                <label>Provider / Contact Name *</label>
                <input
                  required
                  type="text"
                  placeholder="e.g. CleanCare Services"
                  value={provForm.providerName}
                  onChange={(e) => setProvForm({ ...provForm, providerName: e.target.value })}
                />
              </div>
              <div className="exp-field">
                <label>Company Name (Optional)</label>
                <input
                  type="text"
                  value={provForm.companyName}
                  onChange={(e) => setProvForm({ ...provForm, companyName: e.target.value })}
                />
              </div>
              <div className="exp-field">
                <label>Phone Number *</label>
                <input
                  required
                  type="tel"
                  value={provForm.phone}
                  onChange={(e) => setProvForm({ ...provForm, phone: e.target.value })}
                />
              </div>
              <div className="exp-field">
                <label>Service Category *</label>
                {!useCustomCat ? (
                  <select
                    value={provForm.serviceCategoryName}
                    onChange={(e) =>
                      setProvForm({ ...provForm, serviceCategoryName: e.target.value })
                    }
                  >
                    {(providerData.serviceCategories || []).map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    required
                    type="text"
                    placeholder="Enter custom service category"
                    value={provForm.customCategoryName}
                    onChange={(e) =>
                      setProvForm({ ...provForm, customCategoryName: e.target.value })
                    }
                  />
                )}
                <button
                  type="button"
                  style={{
                    border: 0,
                    background: 'transparent',
                    color: '#326d75',
                    fontSize: '11px',
                    fontWeight: 700,
                    textAlign: 'left',
                    padding: 0,
                    cursor: 'pointer',
                  }}
                  onClick={() => setUseCustomCat(!useCustomCat)}
                >
                  {useCustomCat ? '← Choose from list' : '+ Add custom service category'}
                </button>
              </div>
              <div className="exp-field">
                <label>Agreed Amount / Rate (₹)</label>
                <input
                  type="number"
                  min="0"
                  value={provForm.agreedAmount}
                  onChange={(e) => setProvForm({ ...provForm, agreedAmount: e.target.value })}
                />
              </div>
              <div className="exp-field">
                <label>Payment Frequency</label>
                <select
                  value={provForm.paymentFrequency}
                  onChange={(e) =>
                    setProvForm({ ...provForm, paymentFrequency: e.target.value })
                  }
                >
                  <option value="One-time">One-time</option>
                  <option value="Weekly">Weekly</option>
                  <option value="Monthly">Monthly</option>
                  <option value="Yearly">Yearly</option>
                  <option value="Custom">Custom</option>
                </select>
              </div>
              <div className="exp-field">
                <label>Payment Due Day</label>
                <input
                  type="number"
                  min="1"
                  max="31"
                  value={provForm.paymentDueDay}
                  onChange={(e) => setProvForm({ ...provForm, paymentDueDay: e.target.value })}
                />
              </div>
              <div className="exp-field">
                <label>UPI ID (Optional)</label>
                <input
                  type="text"
                  placeholder="vendor@upi"
                  value={provForm.upiId}
                  onChange={(e) => setProvForm({ ...provForm, upiId: e.target.value })}
                />
              </div>
              <div className="exp-field">
                <label>Agreement / Contract Doc</label>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                />
              </div>
            </div>

            <div className="exp-filter-grid" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', marginBottom: '10px' }}>
              <div className="exp-field">
                <label>Bank Name (Optional)</label>
                <input
                  type="text"
                  value={provForm.bankName}
                  onChange={(e) => setProvForm({ ...provForm, bankName: e.target.value })}
                />
              </div>
              <div className="exp-field">
                <label>Bank Account No (Encrypted)</label>
                <input
                  type="password"
                  value={provForm.accountNumber}
                  onChange={(e) => setProvForm({ ...provForm, accountNumber: e.target.value })}
                />
              </div>
              <div className="exp-field">
                <label>IFSC Code</label>
                <input
                  type="text"
                  value={provForm.ifscCode}
                  onChange={(e) => setProvForm({ ...provForm, ifscCode: e.target.value.toUpperCase() })}
                />
              </div>
              <div className="exp-field">
                <label>Email</label>
                <input
                  type="email"
                  value={provForm.email}
                  onChange={(e) => setProvForm({ ...provForm, email: e.target.value })}
                />
              </div>
            </div>

            <div className="exp-field" style={{ marginBottom: '10px' }}>
              <label>Notes</label>
              <input
                type="text"
                value={provForm.notes}
                onChange={(e) => setProvForm({ ...provForm, notes: e.target.value })}
              />
            </div>

            <div className="exp-modal-footer-sticky">
              <button type="submit" className="exp-btn-primary" disabled={saving}>
                {saving ? 'Saving...' : editingProv ? 'Update Provider Details' : 'Save Service Provider'}
              </button>
            </div>
          </form>
        </div>
      </IonModal>

      {/* PAY SERVICE PROVIDER MODAL */}
      <IonModal isOpen={Boolean(payTarget)} onDidDismiss={() => setPayTarget(null)}>
        {payTarget && (
          <div className="exp-modal-sheet">
            <div className="exp-modal-header">
              <div>
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}>
                  Pay Provider • {payTarget.providerName}
                </h3>
                <p style={{ margin: '2px 0 0', fontSize: '11.5px', color: '#64748b' }}>
                  {payTarget.serviceCategoryName} • {payTarget.propertyId?.name}
                </p>
              </div>
              <button type="button" className="exp-btn-secondary" onClick={() => setPayTarget(null)}>
                <IonIcon icon={closeOutline} />
              </button>
            </div>
            <form onSubmit={handleSubmitPay}>
              <PartialPaymentSummary
                totalAmount={Number(payForm.totalBillAmount || payTarget.agreedAmount || 0)}
                paidSoFar={Math.max(
                  0,
                  Number(payForm.totalBillAmount || 0) - Number(payTarget.pendingAmount || 0)
                )}
                payingNow={Number(payForm.amount || 0)}
                previousPayments={payTarget.recentPayments || []}
                totalLabel="Total Bill"
              />
              <div className="exp-field" style={{ marginBottom: '10px' }}>
                <label>Payment Description *</label>
                <input
                  required
                  type="text"
                  value={payForm.title}
                  onChange={(e) => setPayForm({ ...payForm, title: e.target.value })}
                />
              </div>
              <div className="exp-filter-grid" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', marginBottom: '10px' }}>
                <div className="exp-field">
                  <label>Total Bill Amount (₹) *</label>
                  <input
                    required
                    type="number"
                    min="1"
                    value={payForm.totalBillAmount}
                    onChange={(e) => setPayForm({ ...payForm, totalBillAmount: e.target.value })}
                  />
                </div>
                <div className="exp-field">
                  <label>Paying Now (₹) *</label>
                  <input
                    required
                    type="number"
                    min="1"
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
                  <label>Billing Period / Month</label>
                  <input
                    type="month"
                    value={payForm.billingPeriod}
                    onChange={(e) => setPayForm({ ...payForm, billingPeriod: e.target.value })}
                  />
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
                  <label>Reference / Invoice #</label>
                  <input
                    type="text"
                    value={payForm.paymentReference}
                    onChange={(e) => setPayForm({ ...payForm, paymentReference: e.target.value })}
                  />
                </div>
              </div>

              {payForm.paymentMethod !== 'UPI' && (
                <div className="exp-field" style={{ marginBottom: '10px' }}>
                  <label>Attach Proof / Receipt (Optional)</label>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={(e) => setPayProof(e.target.files?.[0] || null)}
                  />
                </div>
              )}

              <div className="exp-field" style={{ marginBottom: '14px' }}>
                <label>Notes</label>
                <input
                  type="text"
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
                    : `Record ${MONEY(Number(payForm.amount || 0))} Payment`}
                </button>
              </div>
            </form>
          </div>
        )}
      </IonModal>

      {/* PROVIDER DETAILS & HISTORY MODAL */}
      <IonModal isOpen={Boolean(detailData)} onDidDismiss={() => setDetailData(null)}>
        {detailData && (
          <div className="exp-modal-sheet">
            <div className="exp-modal-header">
              <div>
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}>
                  {detailData.provider?.providerName} • Payment History
                </h3>
                <p style={{ margin: '2px 0 0', fontSize: '11.5px', color: '#64748b' }}>
                  {detailData.provider?.serviceCategoryName} • {detailData.provider?.propertyId?.name}
                </p>
              </div>
              <button type="button" className="exp-btn-secondary" onClick={() => setDetailData(null)}>
                <IonIcon icon={closeOutline} />
              </button>
            </div>
            {(detailData.payments || []).length === 0 ? (
              <p style={{ fontSize: '12.5px', color: '#64748b' }}>No payments recorded yet for this provider.</p>
            ) : (
              detailData.payments.map((p: any) => (
                <div key={p._id} className="exp-list-card">
                  <div className="exp-list-card__top">
                    <div>
                      <strong>{MONEY(p.amount)}</strong>{' '}
                      <span className="exp-staff-role">{p.paymentMethod}</span>
                      <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                        {new Date(p.paymentDate).toLocaleDateString('en-IN')} • {p.paymentReference || p.upiTransactionRef || 'No Ref'}
                      </div>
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
                </div>
              ))
            )}
          </div>
        )}
      </IonModal>
    </div>
  );
};
