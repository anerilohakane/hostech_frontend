import React, { useEffect, useState } from 'react';
import { IonIcon, IonModal } from '@ionic/react';
import {
  addOutline,
  cashOutline,
  checkmarkCircleOutline,
  closeOutline,
  createOutline,
  documentAttachOutline,
  flashOutline,
  receiptOutline,
  shieldCheckmarkOutline,
  timeOutline,
  trashOutline,
  walletOutline,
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
  mode: 'bills' | 'other' | 'payments';
  properties: any[];
  categories: any[];
  selectedProperty: string;
  filterMonth: string;
  canManage: boolean;
  expenses: any[];
  unifiedPayments: { payments: any[]; summary: any };
  onReload: () => Promise<void>;
  onToast: (msg: string) => void;
  onLaunchUpi: (prompt: PendingUpiPrompt) => void;
}

export const ExpenseBillsAndOtherTab: React.FC<Props> = ({
  mode,
  properties,
  categories,
  selectedProperty,
  filterMonth,
  canManage,
  expenses,
  unifiedPayments,
  onReload,
  onToast,
  onLaunchUpi,
}) => {
  const [saving, setSaving] = useState(false);

  // Add / Edit Bill or Other Expense Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<any>(null);
  const [showOptional, setShowOptional] = useState(false);
  const [previousBills, setPreviousBills] = useState<any[]>([]);
  const [inlineNewCat, setInlineNewCat] = useState(false);
  const [inlineCatName, setInlineCatName] = useState('');

  const [expForm, setExpForm] = useState({
    propertyId: '',
    categoryId: '',
    expenseSection: 'utility_bill' as 'utility_bill' | 'other',
    title: '',
    vendorName: '',
    consumerAccountNumber: '',
    invoiceNumber: '',
    billingPeriod: new Date().toISOString().slice(0, 7),
    billDate: new Date().toISOString().slice(0, 10),
    expenseDate: new Date().toISOString().slice(0, 10),
    dueDate: '',
    isVariableAmount: true,
    amount: '',
    taxAmount: '',
    paymentStatus: 'Pending' as 'Paid' | 'Pending' | 'Partially Paid',
    initialPaidAmount: '',
    paymentMethod: 'Cash' as PaymentMethod,
    paymentReference: '',
    description: '',
    notes: '',
  });
  const [billFile, setBillFile] = useState<File | null>(null);

  // Record Payment (Cash/Bank or UPI Intent) Modal
  const [payExpenseTarget, setPayExpenseTarget] = useState<any>(null);
  const [payExpenseHistory, setPayExpenseHistory] = useState<any[]>([]);
  const [payAmt, setPayAmt] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('Cash');
  const [payUpiId, setPayUpiId] = useState('');
  const [payRef, setPayRef] = useState('');
  const [payDate, setPayDate] = useState(new Date().toISOString().slice(0, 10));
  const [payNotes, setPayNotes] = useState('');
  const [payProof, setPayProof] = useState<File | null>(null);

  // Payment History Details Modal for a single Expense
  const [historyModal, setHistoryModal] = useState<any>(null);

  // Payment Filters (Payments tab)
  const [paySectionFilter, setPaySectionFilter] = useState('');
  const [payMethodFilter, setPayMethodFilter] = useState('');
  const [payStatusFilter, setPayStatusFilter] = useState('');

  // Audited Payment Correction Modal
  const [correctTarget, setCorrectTarget] = useState<any>(null);
  const [correctForm, setCorrectForm] = useState({
    amount: '',
    paymentMethod: 'Cash' as PaymentMethod,
    paymentReference: '',
    paymentStatus: 'CONFIRMED' as 'PENDING' | 'CONFIRMED' | 'FAILED' | 'REVERSED',
    reason: '',
  });

  // Load previous bills inside Utility Bill modal before creating
  useEffect(() => {
    if (
      formOpen &&
      expForm.expenseSection === 'utility_bill' &&
      expForm.propertyId
    ) {
      expenseService
        .getPreviousBills({
          propertyId: expForm.propertyId,
          categoryId: expForm.categoryId || undefined,
          consumerAccountNumber: expForm.consumerAccountNumber || undefined,
          limit: 5,
        })
        .then(setPreviousBills)
        .catch(() => setPreviousBills([]));
    }
  }, [
    formOpen,
    expForm.expenseSection,
    expForm.propertyId,
    expForm.categoryId,
    expForm.consumerAccountNumber,
  ]);

  const utilityCategories = categories.filter(
    (c) => c.categoryScope === 'utility_bill' || !c.categoryScope
  );
  const otherCategories = categories.filter(
    (c) => c.categoryScope === 'general' || c.categoryScope === 'service_provider' || !c.categoryScope
  );

  const visibleExpenses = expenses.filter((e) => {
    if (mode === 'bills') return e.expenseSection === 'utility_bill';
    if (mode === 'other') return !e.expenseSection || e.expenseSection === 'other';
    return true;
  });

  const openAddForm = (sec: 'utility_bill' | 'other') => {
    setEditingExpense(null);
    setInlineNewCat(false);
    setInlineCatName('');
    const pool = sec === 'utility_bill' ? utilityCategories : otherCategories;
    setExpForm({
      propertyId: selectedProperty || properties[0]?._id || '',
      categoryId: pool[0]?._id || categories[0]?._id || '',
      expenseSection: sec,
      title: '',
      vendorName: '',
      consumerAccountNumber: '',
      invoiceNumber: '',
      billingPeriod: filterMonth || new Date().toISOString().slice(0, 7),
      billDate: new Date().toISOString().slice(0, 10),
      expenseDate: new Date().toISOString().slice(0, 10),
      dueDate: '',
      isVariableAmount: sec === 'utility_bill',
      amount: '',
      taxAmount: '',
      paymentStatus: 'Pending',
      initialPaidAmount: '',
      paymentMethod: 'Cash',
      paymentReference: '',
      description: '',
      notes: '',
    });
    setBillFile(null);
    setShowOptional(sec === 'utility_bill');
    setFormOpen(true);
  };

  const openEditForm = (exp: any) => {
    setEditingExpense(exp);
    setInlineNewCat(false);
    setExpForm({
      propertyId: String(exp.propertyId?._id || exp.propertyId || ''),
      categoryId: String(exp.categoryId?._id || exp.categoryId || ''),
      expenseSection: exp.expenseSection === 'utility_bill' ? 'utility_bill' : 'other',
      title: exp.title || '',
      vendorName: exp.vendorName || '',
      consumerAccountNumber: exp.consumerAccountNumber || '',
      invoiceNumber: exp.invoiceNumber || '',
      billingPeriod: exp.billingPeriod || filterMonth,
      billDate: exp.billDate ? String(exp.billDate).slice(0, 10) : String(exp.expenseDate).slice(0, 10),
      expenseDate: exp.expenseDate ? String(exp.expenseDate).slice(0, 10) : '',
      dueDate: exp.dueDate ? String(exp.dueDate).slice(0, 10) : '',
      isVariableAmount: Boolean(exp.isVariableAmount),
      amount: String(exp.amount || ''),
      taxAmount: String(exp.taxAmount || ''),
      paymentStatus: exp.paymentStatus || 'Pending',
      initialPaidAmount: String(exp.amountPaid || ''),
      paymentMethod: 'Cash',
      paymentReference: '',
      description: exp.description || '',
      notes: exp.notes || '',
    });
    setBillFile(null);
    setShowOptional(true);
    setFormOpen(true);
  };

  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expForm.propertyId || !expForm.title.trim() || !expForm.vendorName.trim()) {
      onToast('PG property, title, and vendor/provider are required.');
      return;
    }

    const total = Number(expForm.amount);
    if (!Number.isFinite(total) || total <= 0) {
      onToast('Amount must be greater than ₹0.');
      return;
    }

    if (expForm.paymentStatus === 'Partially Paid') {
      const initPaid = Number(expForm.initialPaidAmount || 0);
      if (!Number.isFinite(initPaid) || initPaid <= 0 || initPaid >= total) {
        onToast('For Partially Paid, enter paid amount greater than ₹0 and less than total amount.');
        return;
      }
    }

    setSaving(true);
    try {
      let categoryIdToUse = expForm.categoryId;
      if (inlineNewCat && inlineCatName.trim()) {
        const createdCat = await expenseService.createCategory({
          name: inlineCatName.trim(),
          categoryScope: expForm.expenseSection === 'utility_bill' ? 'utility_bill' : 'general',
        });
        categoryIdToUse = String(createdCat._id);
      }

      const fd = new FormData();
      fd.append('propertyId', expForm.propertyId);
      fd.append('categoryId', categoryIdToUse);
      fd.append('expenseSection', expForm.expenseSection);
      fd.append('title', expForm.title.trim());
      fd.append('vendorName', expForm.vendorName.trim());
      fd.append('consumerAccountNumber', expForm.consumerAccountNumber.trim());
      fd.append('invoiceNumber', expForm.invoiceNumber.trim());
      fd.append('billingPeriod', expForm.billingPeriod.trim());
      if (expForm.billDate) fd.append('billDate', expForm.billDate);
      fd.append('expenseDate', expForm.expenseDate);
      if (expForm.dueDate) fd.append('dueDate', expForm.dueDate);
      fd.append('isVariableAmount', String(expForm.isVariableAmount));
      fd.append('amount', String(total));
      if (expForm.taxAmount) fd.append('taxAmount', String(expForm.taxAmount));
      fd.append('description', expForm.description.trim());
      fd.append('notes', expForm.notes.trim());

      if (!editingExpense) {
        fd.append('paymentStatus', expForm.paymentStatus);
        if (expForm.paymentStatus === 'Partially Paid') {
          fd.append('initialPaidAmount', String(expForm.initialPaidAmount));
        }
        fd.append('paymentMethod', expForm.paymentMethod);
        fd.append('paymentReference', expForm.paymentReference.trim());
      }
      if (billFile) fd.append('attachment', billFile);

      if (editingExpense) {
        await expenseService.updateExpense(editingExpense._id, fd);
        onToast('Updated record cleanly.');
      } else {
        await expenseService.createExpense(fd);
        onToast(
          expForm.expenseSection === 'utility_bill'
            ? 'Utility bill saved!'
            : 'Expense recorded!'
        );
      }
      setFormOpen(false);
      await onReload();
    } catch (err) {
      onToast(extractErrorMessage(err, 'Failed to save expense.'));
    } finally {
      setSaving(false);
    }
  };

  const openPayModal = (exp: any) => {
    setPayExpenseTarget(exp);
    setPayExpenseHistory([]);
    setPayAmt(String(exp.remainingAmount || exp.amount || ''));
    setPayMethod('Cash');
    setPayUpiId('');
    setPayRef('');
    setPayDate(new Date().toISOString().slice(0, 10));
    setPayNotes('');
    setPayProof(null);
    expenseService
      .getPaymentHistory(exp._id)
      .then((res) => setPayExpenseHistory(res?.payments || []))
      .catch(() => setPayExpenseHistory([]));
  };

  const handlePaySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payExpenseTarget) return;
    const amt = Number(payAmt);
    if (!Number.isFinite(amt) || amt <= 0 || amt > Number(payExpenseTarget.remainingAmount || 0)) {
      onToast(`Enter amount between ₹1 and ${MONEY(payExpenseTarget.remainingAmount)}.`);
      return;
    }

    setSaving(true);
    try {
      if (payMethod === 'UPI' && !payRef.trim()) {
        if (!payUpiId.trim()) {
          onToast('Enter the payee UPI ID or manually enter the completed UTR reference.');
          setSaving(false);
          return;
        }
        const res = await expenseService.initiateExpenseUpiPayment(payExpenseTarget._id, {
          payeeUpiId: payUpiId.trim(),
          payeeName: payExpenseTarget.vendorName,
          amount: amt,
          notes: payNotes.trim(),
        });
        setPayExpenseTarget(null);
        await onReload();
        launchUpiIntentUrl(res.upiUri);
        onLaunchUpi({
          paymentId: String(res.payment._id),
          amount: res.amount,
          payeeName: payExpenseTarget.vendorName,
          payeeUpiId: res.payeeUpiId,
          upiUri: res.upiUri,
          transactionRef: res.transactionRef,
          title: payExpenseTarget.title,
        });
        return;
      }

      const fd = new FormData();
      fd.append(
        'payload',
        JSON.stringify({
          amount: amt,
          paymentMethod: payMethod,
          paymentReference: payRef.trim(),
          paymentDate: payDate,
          notes: payNotes.trim(),
          idempotencyKey: `exp-${payExpenseTarget._id}-${Date.now()}`,
        })
      );
      if (payProof) fd.append('proof', payProof);
      await expenseService.recordPayment(payExpenseTarget._id, fd);
      setPayExpenseTarget(null);
      onToast(`Recorded ${MONEY(amt)} payment!`);
      await onReload();
    } catch (err) {
      onToast(extractErrorMessage(err, 'Failed to record payment.'));
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async (exp: any) => {
    try {
      await expenseService.archiveOrDeleteExpense(exp._id, 'archive');
      onToast('Expense archived.');
      await onReload();
    } catch (err) {
      onToast(extractErrorMessage(err, 'Could not archive expense.'));
    }
  };

  const handleConfirmPendingExpense = async (exp: any) => {
    try {
      await expenseService.confirmExpense(exp._id);
      onToast('Recurring expense confirmed.');
      await onReload();
    } catch (err) {
      onToast(extractErrorMessage(err, 'Could not confirm expense.'));
    }
  };

  const handleViewHistory = async (exp: any) => {
    try {
      const res = await expenseService.getPaymentHistory(exp._id);
      setHistoryModal({ ...res, title: exp.title, vendorName: exp.vendorName });
    } catch (err) {
      onToast(extractErrorMessage(err, 'Could not load payment history.'));
    }
  };

  const handleOpenCorrect = (p: any) => {
    setCorrectTarget(p);
    setCorrectForm({
      amount: String(p.amount || ''),
      paymentMethod: p.paymentMethod || 'Cash',
      paymentReference: p.paymentReference || '',
      paymentStatus: p.paymentStatus || 'CONFIRMED',
      reason: '',
    });
  };

  const handleSubmitCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!correctTarget || correctForm.reason.trim().length < 3) {
      onToast('Please enter a correction reason (min 3 characters).');
      return;
    }
    setSaving(true);
    try {
      await expenseService.correctPayment(correctTarget._id, {
        amount: Number(correctForm.amount),
        paymentMethod: correctForm.paymentMethod,
        paymentReference: correctForm.paymentReference.trim(),
        paymentStatus: correctForm.paymentStatus,
        reason: correctForm.reason.trim(),
      });
      setCorrectTarget(null);
      onToast('Payment corrected with audit log.');
      await onReload();
    } catch (err) {
      onToast(extractErrorMessage(err, 'Correction failed.'));
    } finally {
      setSaving(false);
    }
  };

  const filteredUnifiedPayments = (unifiedPayments.payments || []).filter((p: any) => {
    if (paySectionFilter && (p.expenseSection || 'other') !== paySectionFilter) return false;
    if (payMethodFilter && p.paymentMethod !== payMethodFilter) return false;
    if (payStatusFilter && (p.paymentStatus || 'CONFIRMED') !== payStatusFilter) return false;
    return true;
  });

  return (
    <div>
      {mode === 'payments' ? (
        <div>
          {/* Unified Payment Summary */}
          <div className="exp-kpi-grid">
            <div className="exp-kpi-card exp-kpi-card--paid">
              <span className="exp-kpi-label">Confirmed Paid</span>
              <strong className="exp-kpi-value" style={{ color: '#15803d' }}>
                {MONEY(unifiedPayments.summary?.totalConfirmedAmount)}
              </strong>
              <span className="exp-kpi-sub">Verified transactions</span>
            </div>
            <div className="exp-kpi-card exp-kpi-card--pending">
              <span className="exp-kpi-label">Pending UPI Confirmation</span>
              <strong className="exp-kpi-value" style={{ color: '#4338ca' }}>
                {MONEY(unifiedPayments.summary?.totalPendingUpiAmount)}
              </strong>
              <span className="exp-kpi-sub">
                {unifiedPayments.summary?.pendingUpiCount || 0} awaiting UTR / proof
              </span>
            </div>
          </div>

          <div className="exp-card">
            <div className="exp-filter-grid">
              <div className="exp-field">
                <label>Section</label>
                <select
                  value={paySectionFilter}
                  onChange={(e) => setPaySectionFilter(e.target.value)}
                >
                  <option value="">All Sections</option>
                  <option value="staff_salary">Staff Salaries</option>
                  <option value="service_provider">Service Providers</option>
                  <option value="utility_bill">Bills & Utilities</option>
                  <option value="other">Other Expenses</option>
                </select>
              </div>
              <div className="exp-field">
                <label>Method</label>
                <select
                  value={payMethodFilter}
                  onChange={(e) => setPayMethodFilter(e.target.value)}
                >
                  <option value="">All Methods</option>
                  <option value="UPI">UPI</option>
                  <option value="Cash">Cash</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Card">Card</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="exp-field">
                <label>Status</label>
                <select
                  value={payStatusFilter}
                  onChange={(e) => setPayStatusFilter(e.target.value)}
                >
                  <option value="">All Statuses</option>
                  <option value="CONFIRMED">Confirmed</option>
                  <option value="PENDING">Pending UTR</option>
                  <option value="FAILED">Failed</option>
                  <option value="REVERSED">Reversed</option>
                </select>
              </div>
            </div>
          </div>

          {filteredUnifiedPayments.length === 0 ? (
            <div className="exp-card" style={{ textAlign: 'center', padding: '24px' }}>
              <IonIcon icon={walletOutline} style={{ fontSize: '30px', color: '#326d75' }} />
              <p style={{ margin: '8px 0 0', fontSize: '12.5px', color: '#64748b' }}>
                No payment transactions match selected filters.
              </p>
            </div>
          ) : (
            filteredUnifiedPayments.map((p: any) => {
              const exp = p.expenseId || {};
              const status = p.paymentStatus || 'CONFIRMED';
              return (
                <div key={p._id} className="exp-list-card">
                  <div className="exp-list-card__top">
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: '14.5px' }}>{MONEY(p.amount)}</strong>
                        <span className="exp-staff-role">{p.paymentMethod}</span>
                        <span className="exp-staff-role">{p.expenseSection || exp.expenseSection || 'other'}</span>
                      </div>
                      <div style={{ fontSize: '12.5px', fontWeight: 700, marginTop: '3px', color: '#1e293b' }}>
                        {exp.title || 'Expense Payment'} • {exp.vendorName || ''}
                      </div>
                      <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                        {p.propertyId?.name || 'PG'} • {new Date(p.paymentDate).toLocaleDateString('en-IN')} • Ref:{' '}
                        {p.paymentReference || p.upiTransactionRef || '—'}
                        {p.payeeUpiIdSnapshot ? ` • To: ${p.payeeUpiIdSnapshot}` : ''}
                      </div>
                      {exp.amount > 0 && (
                        <div style={{ fontSize: '11px', color: '#475569', marginTop: '2px' }}>
                          Payable: {MONEY(exp.amount)} • Total Paid: {MONEY(exp.amountPaid)} • Remaining: {MONEY(exp.remainingAmount)}
                        </div>
                      )}
                      {p.correctionHistory?.length > 0 && (
                        <div style={{ fontSize: '10.5px', color: '#b45309', marginTop: '3px' }}>
                          Audited edits: {p.correctionHistory.length} (Last: {p.correctionHistory[p.correctionHistory.length - 1].reason})
                        </div>
                      )}
                    </div>
                    <span
                      className={`exp-status-pill ${
                        status === 'PENDING'
                          ? 'exp-badge-upi'
                          : status === 'FAILED' || status === 'REVERSED'
                          ? 'exp-badge-overdue'
                          : 'exp-status-pill--paid'
                      }`}
                    >
                      {status}
                    </span>
                  </div>

                  <div className="exp-actions-row">
                    {canManage && status === 'PENDING' && (
                      <button
                        type="button"
                        className="exp-btn-orange"
                        onClick={() =>
                          onLaunchUpi({
                            paymentId: String(p._id),
                            amount: p.amount,
                            payeeName: exp.vendorName || 'Payee',
                            payeeUpiId: p.payeeUpiIdSnapshot || '',
                            upiUri: p.upiUri || '',
                            transactionRef: p.upiTransactionRef || '',
                            title: exp.title || 'Expense Payment',
                          })
                        }
                      >
                        <IonIcon icon={checkmarkCircleOutline} /> Confirm UTR / Fail
                      </button>
                    )}
                    {canManage && (
                      <button
                        type="button"
                        className="exp-btn-secondary"
                        onClick={() => handleOpenCorrect(p)}
                      >
                        <IonIcon icon={createOutline} /> Audited Correction
                      </button>
                    )}
                    {p.proofAttachment?.filePath && (
                      <a
                        className="exp-btn-secondary"
                        href={
                          p.proofAttachment.cloudinaryUrl?.startsWith('http')
                            ? p.proofAttachment.cloudinaryUrl
                            : expenseService.getPrivateFileUrl(p.proofAttachment.filePath)
                        }
                        target="_blank"
                        rel="noreferrer"
                      >
                        <IonIcon icon={documentAttachOutline} /> Proof
                      </a>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        /* BILLS & UTILITIES OR OTHER EXPENSES */
        <div>
          <div className="exp-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h4 style={{ margin: 0, fontSize: '14.5px', fontWeight: 800 }}>
                {mode === 'bills' ? 'Bills & Utilities' : 'Other Expenses'} ({visibleExpenses.length})
              </h4>
              <p style={{ margin: '2px 0 0', fontSize: '11.5px', color: '#64748b' }}>
                {mode === 'bills'
                  ? 'Electricity, Wi-Fi, Water, Gas, Rent, GST & Taxes, Maintenance (with prior bill history)'
                  : 'Mattresses, furniture, cleaning supplies, kitchen provisions & emergency repairs'}
              </p>
            </div>
            {canManage && (
              <button
                type="button"
                className="exp-btn-orange"
                onClick={() => openAddForm(mode === 'bills' ? 'utility_bill' : 'other')}
              >
                <IonIcon icon={addOutline} />
                {mode === 'bills' ? 'Record Bill' : 'Add Expense'}
              </button>
            )}
          </div>

          {visibleExpenses.length === 0 ? (
            <div className="exp-card" style={{ textAlign: 'center', padding: '26px 16px' }}>
              <IonIcon icon={receiptOutline} style={{ fontSize: '32px', color: '#326d75' }} />
              <h4 style={{ margin: '8px 0 4px' }}>
                No {mode === 'bills' ? 'utility bills' : 'other expenses'} found
              </h4>
              <p style={{ margin: 0, fontSize: '12.5px', color: '#64748b' }}>
                Click {mode === 'bills' ? '"Record Bill"' : '"Add Expense"'} above to log your first entry.
              </p>
            </div>
          ) : (
            visibleExpenses.map((exp: any) => {
              const pillCls =
                exp.paymentStatus === 'Paid'
                  ? 'exp-status-pill--paid'
                  : exp.paymentStatus === 'Partially Paid'
                  ? 'exp-status-pill--partial'
                  : 'exp-status-pill--pending';
              return (
                <div className="exp-list-card" key={exp._id}>
                  <div className="exp-list-card__top">
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: '14.5px' }}>{exp.title}</strong>
                        <span className="exp-staff-role">{exp.categoryNameSnapshot}</span>
                        {exp.isTaxRecord && (
                          <span className="exp-staff-role" style={{ background: '#fef3c7', color: '#92400e' }}>
                            Tax/GST Separate
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '3px' }}>
                        {exp.propertyId?.name || 'PG'} • {exp.vendorName} •{' '}
                        {new Date(exp.expenseDate).toLocaleDateString('en-IN')}
                        {exp.billingPeriod ? ` • Period: ${exp.billingPeriod}` : ''}
                        {exp.consumerAccountNumber ? ` • A/C: ${exp.consumerAccountNumber}` : ''}
                        {exp.dueDate
                          ? ` • Due: ${new Date(exp.dueDate).toLocaleDateString('en-IN')}`
                          : ''}
                      </div>
                    </div>
                    <span className={`exp-status-pill ${pillCls}`}>{exp.paymentStatus}</span>
                  </div>

                  <div className="exp-amounts-strip">
                    <div>
                      <span>Original Amount</span>
                      <strong>{MONEY(exp.amount)}</strong>
                    </div>
                    <div>
                      <span>Paid</span>
                      <strong style={{ color: '#15803d' }}>{MONEY(exp.amountPaid)}</strong>
                    </div>
                    <div>
                      <span>Remaining</span>
                      <strong style={{ color: Number(exp.remainingAmount) > 0 ? '#c2410c' : '#15803d' }}>
                        {MONEY(exp.remainingAmount)}
                      </strong>
                    </div>
                  </div>

                  <div className="exp-actions-row">
                    {canManage && Number(exp.remainingAmount) > 0 && (
                      <button
                        type="button"
                        className="exp-btn-orange"
                        onClick={() => openPayModal(exp)}
                      >
                        <IonIcon icon={cashOutline} /> Record Payment / UPI
                      </button>
                    )}
                    {canManage && exp.requiresConfirmation && (
                      <button
                        type="button"
                        className="exp-btn-secondary"
                        style={{ color: '#15803d', borderColor: '#bbf7d0' }}
                        onClick={() => handleConfirmPendingExpense(exp)}
                      >
                        <IonIcon icon={checkmarkCircleOutline} /> Confirm
                      </button>
                    )}
                    <button
                      type="button"
                      className="exp-btn-secondary"
                      onClick={() => handleViewHistory(exp)}
                    >
                      <IonIcon icon={timeOutline} /> History
                    </button>
                    {exp.attachment?.filePath && (
                      <a
                        className="exp-btn-secondary"
                        href={expenseService.getAttachmentUrl(exp._id)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <IonIcon icon={documentAttachOutline} /> Bill File
                      </a>
                    )}
                    {canManage && (
                      <>
                        <button
                          type="button"
                          className="exp-btn-secondary"
                          onClick={() => openEditForm(exp)}
                        >
                          <IonIcon icon={createOutline} /> Edit
                        </button>
                        <button
                          type="button"
                          className="exp-btn-secondary"
                          onClick={() => handleArchive(exp)}
                        >
                          <IonIcon icon={trashOutline} /> Archive
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* ADD / EDIT UTILITY BILL OR OTHER EXPENSE MODAL */}
      <IonModal isOpen={formOpen} onDidDismiss={() => setFormOpen(false)}>
        <div className="exp-modal-sheet">
          <div className="exp-modal-header">
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}>
              {editingExpense
                ? `Edit ${editingExpense.title}`
                : expForm.expenseSection === 'utility_bill'
                ? 'Record Utility Bill'
                : 'Add Other Expense'}
            </h3>
            <button type="button" className="exp-btn-secondary" onClick={() => setFormOpen(false)}>
              <IonIcon icon={closeOutline} />
            </button>
          </div>

          <form onSubmit={handleSaveExpense}>
            {/* Previous Bills Review Box for Utility Bills */}
            {expForm.expenseSection === 'utility_bill' && previousBills.length > 0 && (
              <div className="exp-prev-bills-box">
                <strong style={{ display: 'block', fontSize: '11.5px', color: '#92400e', marginBottom: '4px' }}>
                  Previous Bills for Review (Variable Amounts)
                </strong>
                {previousBills.map((pb) => (
                  <div key={pb._id} style={{ fontSize: '11.5px', color: '#78350f', display: 'flex', justifyContent: 'space-between', padding: '2px 0' }}>
                    <span>
                      {pb.billingPeriod || new Date(pb.expenseDate).toISOString().slice(0, 7)} • {pb.vendorName}
                    </span>
                    <strong>{MONEY(pb.amount)} ({pb.paymentStatus})</strong>
                  </div>
                ))}
              </div>
            )}

            <div className="exp-filter-grid" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', marginBottom: '10px' }}>
              <div className="exp-field">
                <label>PG / Property *</label>
                <select
                  required
                  value={expForm.propertyId}
                  onChange={(e) => setExpForm({ ...expForm, propertyId: e.target.value })}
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
                <label>Category *</label>
                {!inlineNewCat ? (
                  <select
                    required
                    value={expForm.categoryId}
                    onChange={(e) => setExpForm({ ...expForm, categoryId: e.target.value })}
                  >
                    {(expForm.expenseSection === 'utility_bill' ? utilityCategories : categories).map(
                      (c) => (
                        <option key={c._id} value={c._id}>
                          {c.name}
                        </option>
                      )
                    )}
                  </select>
                ) : (
                  <input
                    required
                    type="text"
                    placeholder="Custom category name"
                    value={inlineCatName}
                    onChange={(e) => setInlineCatName(e.target.value)}
                  />
                )}
                {!editingExpense && (
                  <button
                    type="button"
                    style={{ border: 0, background: 'transparent', color: '#326d75', fontSize: '11px', fontWeight: 700, textAlign: 'left', padding: 0, cursor: 'pointer' }}
                    onClick={() => setInlineNewCat(!inlineNewCat)}
                  >
                    {inlineNewCat ? '← Pick existing' : '+ Add custom category'}
                  </button>
                )}
              </div>

              <div className="exp-field">
                <label>{expForm.expenseSection === 'utility_bill' ? 'Bill Title *' : 'Expense Title *'}</label>
                <input
                  required
                  type="text"
                  placeholder={
                    expForm.expenseSection === 'utility_bill'
                      ? 'e.g. BESCOM Electricity Meter 1'
                      : 'e.g. 4 Foam Mattresses'
                  }
                  value={expForm.title}
                  onChange={(e) => setExpForm({ ...expForm, title: e.target.value })}
                />
              </div>

              <div className="exp-field">
                <label>{expForm.expenseSection === 'utility_bill' ? 'Provider / Board *' : 'Vendor / Paid To *'}</label>
                <input
                  required
                  type="text"
                  placeholder={expForm.expenseSection === 'utility_bill' ? 'e.g. BESCOM / Airtel' : 'Vendor / Store Name'}
                  value={expForm.vendorName}
                  onChange={(e) => setExpForm({ ...expForm, vendorName: e.target.value })}
                />
              </div>

              <div className="exp-field">
                <label>Total Amount (₹) *</label>
                <input
                  required
                  type="number"
                  min="1"
                  step="0.01"
                  value={expForm.amount}
                  onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })}
                />
              </div>

              <div className="exp-field">
                <label>Expense / Bill Date *</label>
                <input
                  required
                  type="date"
                  value={expForm.expenseDate}
                  onChange={(e) => setExpForm({ ...expForm, expenseDate: e.target.value })}
                />
              </div>

              {expForm.expenseSection === 'utility_bill' && (
                <>
                  <div className="exp-field">
                    <label>Billing Period</label>
                    <input
                      type="month"
                      value={expForm.billingPeriod}
                      onChange={(e) => setExpForm({ ...expForm, billingPeriod: e.target.value })}
                    />
                  </div>
                  <div className="exp-field">
                    <label>Consumer / Account No</label>
                    <input
                      type="text"
                      placeholder="Meter / Consumer ID"
                      value={expForm.consumerAccountNumber}
                      onChange={(e) =>
                        setExpForm({ ...expForm, consumerAccountNumber: e.target.value })
                      }
                    />
                  </div>
                </>
              )}
            </div>

            {!editingExpense && (
              <div className="exp-filter-grid" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', marginBottom: '10px' }}>
                <div className="exp-field">
                  <label>Payment Status</label>
                  <select
                    value={expForm.paymentStatus}
                    onChange={(e) =>
                      setExpForm({ ...expForm, paymentStatus: e.target.value as any })
                    }
                  >
                    <option value="Pending">Pending (Pay Later)</option>
                    <option value="Partially Paid">Partially Paid</option>
                    <option value="Paid">Paid in Full</option>
                  </select>
                </div>
                {expForm.paymentStatus === 'Partially Paid' && (
                  <div className="exp-field">
                    <label>Paid Amount (₹) *</label>
                    <input
                      required
                      type="number"
                      min="1"
                      value={expForm.initialPaidAmount}
                      onChange={(e) =>
                        setExpForm({ ...expForm, initialPaidAmount: e.target.value })
                      }
                    />
                    {Number(expForm.amount) > 0 && (
                      <span style={{ fontSize: '11px', color: '#c2410c', fontWeight: 700 }}>
                        Remaining: {MONEY(Math.max(0, Number(expForm.amount) - Number(expForm.initialPaidAmount || 0)))}
                      </span>
                    )}
                  </div>
                )}
                {expForm.paymentStatus !== 'Pending' && (
                  <>
                    <div className="exp-field">
                      <label>Payment Method</label>
                      <select
                        value={expForm.paymentMethod}
                        onChange={(e) =>
                          setExpForm({ ...expForm, paymentMethod: e.target.value as PaymentMethod })
                        }
                      >
                        <option value="Cash">Cash</option>
                        <option value="UPI">UPI</option>
                        <option value="Bank Transfer">Bank Transfer</option>
                        <option value="Card">Card</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div className="exp-field">
                      <label>Transaction Ref / UTR</label>
                      <input
                        type="text"
                        value={expForm.paymentReference}
                        onChange={(e) =>
                          setExpForm({ ...expForm, paymentReference: e.target.value })
                        }
                      />
                    </div>
                  </>
                )}
              </div>
            )}

            <button
              type="button"
              className="exp-optional-toggle"
              style={{ marginBottom: '10px' }}
              onClick={() => setShowOptional(!showOptional)}
            >
              {showOptional ? '− Hide Due Date, Invoice #, Tax & Attachment' : '+ Due Date, Invoice #, Tax & Receipt Upload'}
            </button>

            {showOptional && (
              <div className="exp-filter-grid" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', marginBottom: '10px' }}>
                <div className="exp-field">
                  <label>Due Date</label>
                  <input
                    type="date"
                    value={expForm.dueDate}
                    onChange={(e) => setExpForm({ ...expForm, dueDate: e.target.value })}
                  />
                </div>
                <div className="exp-field">
                  <label>Invoice Number</label>
                  <input
                    type="text"
                    value={expForm.invoiceNumber}
                    onChange={(e) => setExpForm({ ...expForm, invoiceNumber: e.target.value })}
                  />
                </div>
                <div className="exp-field">
                  <label>Tax / GST Component (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={expForm.taxAmount}
                    onChange={(e) => setExpForm({ ...expForm, taxAmount: e.target.value })}
                  />
                </div>
                <div className="exp-field">
                  <label>Bill / Invoice File (JPG/PNG/PDF)</label>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={(e) => setBillFile(e.target.files?.[0] || null)}
                  />
                </div>
                <div className="exp-field" style={{ gridColumn: '1 / -1' }}>
                  <label>Notes</label>
                  <input
                    type="text"
                    value={expForm.notes}
                    onChange={(e) => setExpForm({ ...expForm, notes: e.target.value })}
                  />
                </div>
              </div>
            )}

            <div className="exp-modal-footer-sticky">
              <button type="submit" className="exp-btn-primary" disabled={saving}>
                {saving ? 'Saving...' : editingExpense ? 'Update Record' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      </IonModal>

      {/* RECORD PAYMENT / UPI INTENT MODAL */}
      <IonModal isOpen={Boolean(payExpenseTarget)} onDidDismiss={() => setPayExpenseTarget(null)}>
        {payExpenseTarget && (
          <div className="exp-modal-sheet">
            <div className="exp-modal-header">
              <div>
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}>
                  Record Payment • {payExpenseTarget.title}
                </h3>
                <p style={{ margin: '2px 0 0', fontSize: '11.5px', color: '#64748b' }}>
                  Total: {MONEY(payExpenseTarget.amount)} • Remaining: {MONEY(payExpenseTarget.remainingAmount)}
                </p>
              </div>
              <button type="button" className="exp-btn-secondary" onClick={() => setPayExpenseTarget(null)}>
                <IonIcon icon={closeOutline} />
              </button>
            </div>
            <form onSubmit={handlePaySubmit}>
              <PartialPaymentSummary
                totalAmount={Number(payExpenseTarget.amount || 0)}
                paidSoFar={Number(payExpenseTarget.amountPaid || 0)}
                payingNow={Number(payAmt || 0)}
                previousPayments={payExpenseHistory}
                totalLabel="Original Bill"
              />
              <div className="exp-filter-grid" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', marginBottom: '10px' }}>
                <div className="exp-field">
                  <label>Amount Paying (₹) *</label>
                  <input
                    required
                    type="number"
                    min="1"
                    max={payExpenseTarget.remainingAmount}
                    step="0.01"
                    value={payAmt}
                    onChange={(e) => setPayAmt(e.target.value)}
                  />
                </div>
                <div className="exp-field">
                  <label>Payment Method *</label>
                  <select
                    value={payMethod}
                    onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                  >
                    <option value="Cash">Cash</option>
                    <option value="UPI">UPI (Intent or UTR)</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Card">Card</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                {payMethod === 'UPI' && (
                  <div className="exp-field">
                    <label>Payee UPI ID (To launch UPI app)</label>
                    <input
                      type="text"
                      placeholder="vendor@upi"
                      value={payUpiId}
                      onChange={(e) => setPayUpiId(e.target.value)}
                    />
                  </div>
                )}
                <div className="exp-field">
                  <label>Payment Date</label>
                  <input
                    type="date"
                    value={payDate}
                    onChange={(e) => setPayDate(e.target.value)}
                  />
                </div>
                <div className="exp-field">
                  <label>Transaction Ref / UTR (If already paid)</label>
                  <input
                    type="text"
                    value={payRef}
                    onChange={(e) => setPayRef(e.target.value)}
                  />
                </div>
              </div>
              {payMethod !== 'UPI' && (
                <div className="exp-field" style={{ marginBottom: '10px' }}>
                  <label>Receipt / Proof (Optional)</label>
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
                  value={payNotes}
                  onChange={(e) => setPayNotes(e.target.value)}
                />
              </div>
              <div className="exp-modal-footer-sticky">
                <button type="submit" className="exp-btn-primary" disabled={saving}>
                  <IonIcon icon={payMethod === 'UPI' && !payRef.trim() ? flashOutline : cashOutline} />{' '}
                  {saving
                    ? 'Saving...'
                    : payMethod === 'UPI' && !payRef.trim()
                    ? `Open UPI App (${MONEY(Number(payAmt || 0))})`
                    : `Record ${MONEY(Number(payAmt || 0))} Payment`}
                </button>
              </div>
            </form>
          </div>
        )}
      </IonModal>

      {/* EXPENSE INSTALMENT HISTORY MODAL */}
      <IonModal isOpen={Boolean(historyModal)} onDidDismiss={() => setHistoryModal(null)}>
        {historyModal && (
          <div className="exp-modal-sheet">
            <div className="exp-modal-header">
              <div>
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}>
                  {historyModal.title}
                </h3>
                <p style={{ margin: '2px 0 0', fontSize: '11.5px', color: '#64748b' }}>
                  {historyModal.vendorName} • Status: {historyModal.paymentStatus}
                </p>
              </div>
              <button type="button" className="exp-btn-secondary" onClick={() => setHistoryModal(null)}>
                <IonIcon icon={closeOutline} />
              </button>
            </div>
            <div className="exp-amounts-strip">
              <div>
                <span>Original Amount</span>
                <strong>{MONEY(historyModal.originalAmount)}</strong>
              </div>
              <div>
                <span>Amount Paid</span>
                <strong style={{ color: '#15803d' }}>{MONEY(historyModal.amountPaid)}</strong>
              </div>
              <div>
                <span>Remaining</span>
                <strong style={{ color: '#c2410c' }}>{MONEY(historyModal.remainingAmount)}</strong>
              </div>
            </div>
            {(historyModal.payments || []).map((p: any) => (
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
                      p.paymentStatus === 'PENDING' ? 'exp-badge-upi' : 'exp-status-pill--paid'
                    }`}
                  >
                    {p.paymentStatus || 'CONFIRMED'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </IonModal>

      {/* AUDITED PAYMENT CORRECTION MODAL */}
      <IonModal isOpen={Boolean(correctTarget)} onDidDismiss={() => setCorrectTarget(null)}>
        {correctTarget && (
          <div className="exp-modal-sheet">
            <div className="exp-modal-header">
              <div>
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}>
                  Audited Payment Correction
                </h3>
                <p style={{ margin: '2px 0 0', fontSize: '11.5px', color: '#64748b' }}>
                  Original transaction history is preserved cleanly in audit log.
                </p>
              </div>
              <button type="button" className="exp-btn-secondary" onClick={() => setCorrectTarget(null)}>
                <IonIcon icon={closeOutline} />
              </button>
            </div>
            <form onSubmit={handleSubmitCorrection}>
              <div className="exp-filter-grid" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', marginBottom: '10px' }}>
                <div className="exp-field">
                  <label>Corrected Amount (₹) *</label>
                  <input
                    required
                    type="number"
                    min="1"
                    step="0.01"
                    value={correctForm.amount}
                    onChange={(e) => setCorrectForm({ ...correctForm, amount: e.target.value })}
                  />
                </div>
                <div className="exp-field">
                  <label>Payment Method *</label>
                  <select
                    value={correctForm.paymentMethod}
                    onChange={(e) =>
                      setCorrectForm({ ...correctForm, paymentMethod: e.target.value as PaymentMethod })
                    }
                  >
                    <option value="Cash">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Card">Card</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="exp-field">
                  <label>Payment Status</label>
                  <select
                    value={correctForm.paymentStatus}
                    onChange={(e) =>
                      setCorrectForm({ ...correctForm, paymentStatus: e.target.value as any })
                    }
                  >
                    <option value="CONFIRMED">CONFIRMED</option>
                    <option value="PENDING">PENDING</option>
                    <option value="FAILED">FAILED</option>
                    <option value="REVERSED">REVERSED</option>
                  </select>
                </div>
                <div className="exp-field">
                  <label>Reference / UTR</label>
                  <input
                    type="text"
                    value={correctForm.paymentReference}
                    onChange={(e) =>
                      setCorrectForm({ ...correctForm, paymentReference: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className="exp-field" style={{ marginBottom: '14px' }}>
                <label>Mandatory Audit Reason *</label>
                <input
                  required
                  type="text"
                  placeholder="e.g. Typo in Cash entry or duplicate UTR reversal"
                  value={correctForm.reason}
                  onChange={(e) => setCorrectForm({ ...correctForm, reason: e.target.value })}
                />
              </div>
              <button type="submit" className="exp-btn-primary" disabled={saving}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <IonIcon icon={shieldCheckmarkOutline} />
                  {saving ? 'Applying...' : 'Save Audited Correction'}
                </span>
              </button>
            </form>
          </div>
        )}
      </IonModal>
    </div>
  );
};
