import React, { useEffect, useState } from 'react';
import { IonIcon, IonModal } from '@ionic/react';
import {
  addOutline,
  closeOutline,
  notificationsOutline,
  pauseCircleOutline,
  playCircleOutline,
  pricetagOutline,
  refreshOutline,
  repeatOutline,
  stopCircleOutline,
  trashOutline,
} from 'ionicons/icons';
import { expenseService } from '../../services';
import { extractErrorMessage } from './expenseTypes';

interface Props {
  properties: any[];
  categories: any[];
  recurringRules: any[];
  selectedProperty: string;
  canManage: boolean;
  onReload: () => Promise<void>;
  onToast: (msg: string) => void;
}

export const ExpenseSettingsTab: React.FC<Props> = ({
  properties,
  categories,
  recurringRules,
  selectedProperty,
  canManage,
  onReload,
  onToast,
}) => {
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<any>({
    remindDaysBeforeSalary: 2,
    remindDaysBeforeBill: 3,
    notifyOnDueDate: true,
    notifyOnOverdue: true,
    notifyOnRecurring: true,
    sendMonthEndSummary: true,
    channels: { inApp: true, email: false, push: false },
  });
  const [logs, setLogs] = useState<any[]>([]);

  // Recurring modal
  const [recOpen, setRecOpen] = useState(false);
  const [recForm, setRecForm] = useState({
    propertyId: selectedProperty || properties[0]?._id || '',
    categoryId: categories[0]?._id || '',
    targetType: 'utility_bill' as 'staff_salary' | 'service_provider' | 'utility_bill' | 'other',
    title: '',
    vendorName: '',
    amount: '',
    isVariableAmount: false,
    autoGenerateExpense: true,
    frequency: 'Monthly' as 'Daily' | 'Weekly' | 'Monthly' | 'Yearly' | 'Custom',
    customIntervalDays: '30',
    dueDay: '5',
    startDate: new Date().toISOString().slice(0, 10),
    dueDaysAfterGeneration: '5',
    reminderDaysBefore: '3',
    creationMode: 'Pending' as 'Pending' | 'RequireConfirmation',
  });

  // Category input
  const [newCatName, setNewCatName] = useState('');
  const [newCatScope, setNewCatScope] = useState<'general' | 'utility_bill' | 'service_provider'>('general');

  const loadSettings = async () => {
    try {
      const res = await expenseService.getExpenseSettings({
        propertyId: selectedProperty || undefined,
      });
      if (res.settings) setSettings(res.settings);
      setLogs(res.notificationLogs || []);
    } catch (err) {
      onToast(extractErrorMessage(err, 'Could not load expense settings.'));
    }
  };

  useEffect(() => {
    loadSettings();
  }, [selectedProperty]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await expenseService.updateExpenseSettings({
        propertyId: selectedProperty || null,
        remindDaysBeforeSalary: Number(settings.remindDaysBeforeSalary ?? 2),
        remindDaysBeforeBill: Number(settings.remindDaysBeforeBill ?? 3),
        notifyOnDueDate: Boolean(settings.notifyOnDueDate),
        notifyOnOverdue: Boolean(settings.notifyOnOverdue),
        notifyOnRecurring: Boolean(settings.notifyOnRecurring),
        sendMonthEndSummary: Boolean(settings.sendMonthEndSummary),
        channels: settings.channels,
      });
      onToast('Reminder & notification settings saved!');
    } catch (err) {
      onToast(extractErrorMessage(err, 'Failed to save settings.'));
    } finally {
      setSaving(false);
    }
  };

  const handleRunSync = async (forceMonthEndSummary = false) => {
    setSaving(true);
    try {
      const res = await expenseService.runRecurringSync(
        selectedProperty || undefined,
        forceMonthEndSummary
      );
      onToast(
        `Sync complete: ${res.generatedRecurringCount} generated, ${res.variableBillReminders || 0} variable reminders, ${res.overdueAlerts} overdue alerts, ${res.monthEndSummariesSent || 0} summaries.`
      );
      await Promise.all([onReload(), loadSettings()]);
    } catch (err) {
      onToast(extractErrorMessage(err, 'Recurring sync failed.'));
    } finally {
      setSaving(false);
    }
  };

  const handleCreateRecurring = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await expenseService.createRecurring({
        ...recForm,
        propertyId: recForm.propertyId || selectedProperty || properties[0]?._id,
        categoryId: recForm.categoryId || categories[0]?._id,
        amount: Number(recForm.amount || 0),
        customIntervalDays: Number(recForm.customIntervalDays || 30),
        dueDay: Number(recForm.dueDay || 5),
        dueDaysAfterGeneration: Number(recForm.dueDaysAfterGeneration || 5),
        reminderDaysBefore: Number(recForm.reminderDaysBefore || 3),
        autoGenerateExpense: !recForm.isVariableAmount && recForm.autoGenerateExpense,
      });
      setRecOpen(false);
      onToast('Recurring schedule saved!');
      await Promise.all([onReload(), loadSettings()]);
    } catch (err) {
      onToast(extractErrorMessage(err, 'Failed to create recurring schedule.'));
    } finally {
      setSaving(false);
    }
  };

  const handleRuleStatus = async (ruleId: string, status: 'Active' | 'Paused' | 'Stopped') => {
    try {
      await expenseService.updateRecurring(ruleId, { status });
      onToast(`Recurring rule ${status.toLowerCase()}.`);
      await onReload();
    } catch (err) {
      onToast(extractErrorMessage(err, 'Failed to update rule.'));
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    try {
      await expenseService.createCategory({
        name: newCatName.trim(),
        categoryScope: newCatScope,
      });
      setNewCatName('');
      onToast('Category created!');
      await onReload();
    } catch (err) {
      onToast(extractErrorMessage(err, 'Could not create category.'));
    }
  };

  const handleDeleteOrDeactivateCat = async (cat: any) => {
    try {
      if (cat.usageCount > 0 || cat.isDefault) {
        await expenseService.updateCategory(cat._id, { isActive: !cat.isActive });
        onToast(`${cat.name} ${cat.isActive ? 'deactivated' : 'reactivated'}.`);
      } else {
        await expenseService.deleteCategory(cat._id);
        onToast(`${cat.name} deleted.`);
      }
      await onReload();
    } catch (err) {
      onToast(extractErrorMessage(err, 'Category action failed.'));
    }
  };

  return (
    <div>
      {/* 1. Reminder Timing & Channels */}
      <div className="exp-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
          <div>
            <h4 style={{ margin: 0, fontSize: '14.5px', fontWeight: 800 }}>
              Reminder & Notification Preferences
            </h4>
            <p style={{ margin: '2px 0 0', fontSize: '11.5px', color: '#64748b' }}>
              {selectedProperty ? 'Property-specific settings' : 'Portfolio default reminder schedule'}
            </p>
          </div>
          {canManage && (
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="exp-btn-secondary"
                disabled={saving}
                onClick={() => handleRunSync(false)}
              >
                <IonIcon icon={refreshOutline} /> Run Reminders Now
              </button>
              <button
                type="button"
                className="exp-btn-secondary"
                disabled={saving}
                onClick={() => handleRunSync(true)}
              >
                <IonIcon icon={notificationsOutline} /> Send Month Summary
              </button>
            </div>
          )}
        </div>

        <form onSubmit={handleSaveSettings}>
          <div className="exp-filter-grid" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', marginBottom: '10px' }}>
            <div className="exp-field">
              <label>Remind Days Before Salary</label>
              <input
                type="number"
                min="0"
                max="15"
                value={settings.remindDaysBeforeSalary ?? 2}
                onChange={(e) =>
                  setSettings({ ...settings, remindDaysBeforeSalary: e.target.value })
                }
              />
            </div>
            <div className="exp-field">
              <label>Remind Days Before Utility Bill</label>
              <input
                type="number"
                min="0"
                max="15"
                value={settings.remindDaysBeforeBill ?? 3}
                onChange={(e) =>
                  setSettings({ ...settings, remindDaysBeforeBill: e.target.value })
                }
              />
            </div>
          </div>

          <div className="exp-toggle-row">
            <span style={{ fontSize: '12.5px', fontWeight: 700 }}>Notify on Payment Due Date</span>
            <input
              type="checkbox"
              checked={Boolean(settings.notifyOnDueDate)}
              onChange={(e) => setSettings({ ...settings, notifyOnDueDate: e.target.checked })}
            />
          </div>
          <div className="exp-toggle-row">
            <span style={{ fontSize: '12.5px', fontWeight: 700 }}>Notify When Payment Becomes Overdue</span>
            <input
              type="checkbox"
              checked={Boolean(settings.notifyOnOverdue)}
              onChange={(e) => setSettings({ ...settings, notifyOnOverdue: e.target.checked })}
            />
          </div>
          <div className="exp-toggle-row">
            <span style={{ fontSize: '12.5px', fontWeight: 700 }}>Notify on Recurring & Variable Bills</span>
            <input
              type="checkbox"
              checked={Boolean(settings.notifyOnRecurring)}
              onChange={(e) => setSettings({ ...settings, notifyOnRecurring: e.target.checked })}
            />
          </div>
          <div className="exp-toggle-row">
            <span style={{ fontSize: '12.5px', fontWeight: 700 }}>Month-End Consolidated Expense Summary</span>
            <input
              type="checkbox"
              checked={Boolean(settings.sendMonthEndSummary)}
              onChange={(e) =>
                setSettings({ ...settings, sendMonthEndSummary: e.target.checked })
              }
            />
          </div>

          {canManage && (
            <button type="submit" className="exp-btn-primary" style={{ marginTop: '10px' }} disabled={saving}>
              {saving ? 'Saving...' : 'Save Reminder Settings'}
            </button>
          )}
        </form>
      </div>

      {/* 2. Recurring Expense Schedules */}
      <div className="exp-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
          <div>
            <h4 style={{ margin: 0, fontSize: '14.5px', fontWeight: 800 }}>
              Recurring Schedules ({recurringRules.length})
            </h4>
            <p style={{ margin: '2px 0 0', fontSize: '11.5px', color: '#64748b' }}>
              Fixed salaries/rent auto-generate; variable utility bills create pending bill reminders.
            </p>
          </div>
          {canManage && (
            <button
              type="button"
              className="exp-btn-orange"
              onClick={() => {
                setRecForm((prev) => ({
                  ...prev,
                  propertyId: selectedProperty || properties[0]?._id || '',
                  categoryId: categories[0]?._id || '',
                }));
                setRecOpen(true);
              }}
            >
              <IonIcon icon={addOutline} /> Add Recurring Rule
            </button>
          )}
        </div>

        {recurringRules.length === 0 ? (
          <p style={{ margin: 0, fontSize: '12px', color: '#64748b' }}>
            No recurring rules configured yet.
          </p>
        ) : (
          recurringRules.map((r: any) => (
            <div key={r._id} className="exp-list-card">
              <div className="exp-list-card__top">
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    <strong>{r.title}</strong>
                    <span className="exp-staff-role">{r.frequency}</span>
                    {r.isVariableAmount && (
                      <span className="exp-staff-role" style={{ background: '#fef3c7', color: '#92400e' }}>
                        Variable Bill Reminder
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '3px' }}>
                    {r.propertyId?.name} • {r.vendorName} • Next: {new Date(r.nextRunDate).toLocaleDateString('en-IN')}
                  </div>
                </div>
                <span
                  className={`exp-status-pill ${
                    r.status === 'Active'
                      ? 'exp-status-pill--paid'
                      : r.status === 'Paused'
                      ? 'exp-status-pill--partial'
                      : ''
                  }`}
                >
                  {r.status}
                </span>
              </div>
              {canManage && (
                <div className="exp-actions-row">
                  {r.status !== 'Active' && (
                    <button
                      type="button"
                      className="exp-btn-secondary"
                      onClick={() => handleRuleStatus(r._id, 'Active')}
                    >
                      <IonIcon icon={playCircleOutline} /> Resume
                    </button>
                  )}
                  {r.status === 'Active' && (
                    <button
                      type="button"
                      className="exp-btn-secondary"
                      onClick={() => handleRuleStatus(r._id, 'Paused')}
                    >
                      <IonIcon icon={pauseCircleOutline} /> Pause
                    </button>
                  )}
                  {r.status !== 'Stopped' && (
                    <button
                      type="button"
                      className="exp-btn-secondary"
                      onClick={() => handleRuleStatus(r._id, 'Stopped')}
                    >
                      <IonIcon icon={stopCircleOutline} /> Stop
                    </button>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* 3. Custom Expense Categories */}
      <div className="exp-card">
        <h4 style={{ margin: '0 0 8px', fontSize: '14.5px', fontWeight: 800 }}>
          <IonIcon icon={pricetagOutline} /> Custom & Default Categories ({categories.length})
        </h4>
        {canManage && (
          <form onSubmit={handleCreateCategory} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
            <input
              type="text"
              placeholder="New custom category..."
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              style={{ flex: '1 1 160px', border: '1px solid #d5e0dd', borderRadius: '10px', padding: '7px 10px', fontSize: '12.5px' }}
            />
            <select
              value={newCatScope}
              onChange={(e) => setNewCatScope(e.target.value as any)}
              style={{ border: '1px solid #d5e0dd', borderRadius: '10px', padding: '7px 10px', fontSize: '12.5px' }}
            >
              <option value="general">Other Expense</option>
              <option value="utility_bill">Utility Bill</option>
              <option value="service_provider">Service Provider</option>
            </select>
            <button type="submit" className="exp-btn-orange">
              <IonIcon icon={addOutline} /> Add
            </button>
          </form>
        )}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {categories.map((cat) => (
            <span
              key={cat._id}
              className="exp-quick-chip"
              style={!cat.isActive ? { opacity: 0.5 } : undefined}
            >
              {cat.name} ({cat.usageCount || 0})
              {canManage && (
                <button
                  type="button"
                  style={{ border: 0, background: 'transparent', cursor: 'pointer', color: '#b91c1c', padding: 0, marginLeft: '4px' }}
                  onClick={() => handleDeleteOrDeactivateCat(cat)}
                  title={cat.usageCount > 0 || cat.isDefault ? 'Toggle Active' : 'Delete'}
                >
                  <IonIcon icon={cat.usageCount > 0 || cat.isDefault ? pauseCircleOutline : trashOutline} />
                </button>
              )}
            </span>
          ))}
        </div>
      </div>

      {/* 4. Deduplicated Reminder & Summary Feed */}
      <div className="exp-card">
        <h4 style={{ margin: '0 0 8px', fontSize: '14.5px', fontWeight: 800 }}>
          Notification & Summary History ({logs.length})
        </h4>
        {logs.length === 0 ? (
          <p style={{ margin: 0, fontSize: '12px', color: '#64748b' }}>
            No expense reminders triggered yet. Click "Run Reminders Now" to evaluate due bills & salaries.
          </p>
        ) : (
          logs.slice(0, 15).map((l) => (
            <div key={l._id} style={{ padding: '8px 0', borderBottom: '1px solid #f1f5f4' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                <strong style={{ fontSize: '12.5px' }}>{l.title}</strong>
                <span className="exp-staff-role">{l.notificationType}</span>
              </div>
              <p style={{ margin: '3px 0 0', fontSize: '11.5px', color: '#475569' }}>{l.message}</p>
            </div>
          ))
        )}
      </div>

      {/* ADD RECURRING RULE MODAL */}
      <IonModal isOpen={recOpen} onDidDismiss={() => setRecOpen(false)}>
        <div className="exp-modal-sheet">
          <div className="exp-modal-header">
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}>
              <IonIcon icon={repeatOutline} /> New Recurring Rule
            </h3>
            <button type="button" className="exp-btn-secondary" onClick={() => setRecOpen(false)}>
              <IonIcon icon={closeOutline} />
            </button>
          </div>
          <form onSubmit={handleCreateRecurring}>
            <div className="exp-filter-grid" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', marginBottom: '10px' }}>
              <div className="exp-field">
                <label>PG / Property *</label>
                <select
                  required
                  value={recForm.propertyId}
                  onChange={(e) => setRecForm({ ...recForm, propertyId: e.target.value })}
                >
                  {properties.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="exp-field">
                <label>Category *</label>
                <select
                  required
                  value={recForm.categoryId}
                  onChange={(e) => setRecForm({ ...recForm, categoryId: e.target.value })}
                >
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="exp-field">
                <label>Title *</label>
                <input
                  required
                  type="text"
                  placeholder="e.g. Monthly Building Rent"
                  value={recForm.title}
                  onChange={(e) => setRecForm({ ...recForm, title: e.target.value })}
                />
              </div>
              <div className="exp-field">
                <label>Vendor / Payee *</label>
                <input
                  required
                  type="text"
                  value={recForm.vendorName}
                  onChange={(e) => setRecForm({ ...recForm, vendorName: e.target.value })}
                />
              </div>
              <div className="exp-field">
                <label>Frequency</label>
                <select
                  value={recForm.frequency}
                  onChange={(e) => setRecForm({ ...recForm, frequency: e.target.value as any })}
                >
                  <option value="Weekly">Weekly</option>
                  <option value="Monthly">Monthly</option>
                  <option value="Yearly">Yearly</option>
                  <option value="Daily">Daily</option>
                  <option value="Custom">Custom Interval</option>
                </select>
              </div>
              {recForm.frequency === 'Custom' && (
                <div className="exp-field">
                  <label>Interval Days</label>
                  <input
                    type="number"
                    min="1"
                    max="365"
                    value={recForm.customIntervalDays}
                    onChange={(e) =>
                      setRecForm({ ...recForm, customIntervalDays: e.target.value })
                    }
                  />
                </div>
              )}
              <div className="exp-field">
                <label>{recForm.isVariableAmount ? 'Expected Approx (₹)' : 'Fixed Amount (₹) *'}</label>
                <input
                  required={!recForm.isVariableAmount}
                  type="number"
                  min="0"
                  value={recForm.amount}
                  onChange={(e) => setRecForm({ ...recForm, amount: e.target.value })}
                />
              </div>
              <div className="exp-field">
                <label>Start Date *</label>
                <input
                  required
                  type="date"
                  value={recForm.startDate}
                  onChange={(e) => setRecForm({ ...recForm, startDate: e.target.value })}
                />
              </div>
              <div className="exp-field">
                <label>Due Day (1-31)</label>
                <input
                  type="number"
                  min="1"
                  max="31"
                  value={recForm.dueDay}
                  onChange={(e) => setRecForm({ ...recForm, dueDay: e.target.value })}
                />
              </div>
            </div>

            <div className="exp-toggle-row" style={{ marginBottom: '12px' }}>
              <div>
                <strong style={{ display: 'block', fontSize: '12.5px' }}>
                  Variable Utility Bill (Reminder Only)
                </strong>
                <span style={{ fontSize: '11px', color: '#64748b' }}>
                  Generates a pending reminder instead of assuming the previous amount.
                </span>
              </div>
              <input
                type="checkbox"
                checked={recForm.isVariableAmount}
                onChange={(e) => setRecForm({ ...recForm, isVariableAmount: e.target.checked })}
              />
            </div>

            <div className="exp-modal-footer-sticky">
              <button type="submit" className="exp-btn-primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save Recurring Rule'}
              </button>
            </div>
          </form>
        </div>
      </IonModal>
    </div>
  );
};
