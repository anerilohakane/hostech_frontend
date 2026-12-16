import React, { useEffect, useMemo, useState } from 'react';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonLoading,
  IonPage,
  IonTitle,
  IonToast,
  IonToolbar,
  useIonViewWillEnter,
} from '@ionic/react';
import {
  barChartOutline,
  downloadOutline,
  flashOutline,
  refreshOutline,
  shieldCheckmarkOutline,
} from 'ionicons/icons';
import { useAuth } from '../../context/AuthContext';
import { expenseService, propertyService } from '../../services';
import { ExpenseStaffTab } from '../../components/expenses/ExpenseStaffTab';
import { ExpenseProvidersTab } from '../../components/expenses/ExpenseProvidersTab';
import { ExpenseBillsAndOtherTab } from '../../components/expenses/ExpenseBillsAndOtherTab';
import { ExpenseSettingsTab } from '../../components/expenses/ExpenseSettingsTab';
import { UpiConfirmModal } from '../../components/expenses/UpiConfirmModal';
import { MONEY, PendingUpiPrompt, TrackerTab } from '../../components/expenses/expenseTypes';
import './AdminExpenses.css';

const AdminExpenses: React.FC = () => {
  const { user } = useAuth();

  const canView = useMemo(() => {
    if (!user) return false;
    if (user.role === 'admin') return true;
    if (user.role !== 'staff') return false;
    const perms = user.permissions || [];
    return (
      perms.includes('all') ||
      perms.includes('finance') ||
      perms.includes('expenses') ||
      perms.includes('expenses:view') ||
      perms.includes('expenses:manage') ||
      perms.includes('payments')
    );
  }, [user]);

  const canManage = useMemo(() => {
    if (!user) return false;
    if (user.role === 'admin') return true;
    if (user.role !== 'staff') return false;
    const perms = user.permissions || [];
    return (
      perms.includes('all') ||
      perms.includes('finance') ||
      perms.includes('expenses') ||
      perms.includes('expenses:manage')
    );
  }, [user]);

  const canAccessSalaries = useMemo(() => {
    if (!user) return false;
    if (user.role === 'admin') return true;
    if (user.role !== 'staff') return false;
    const perms = user.permissions || [];
    return (
      perms.includes('all') ||
      perms.includes('finance') ||
      perms.includes('expenses:manage') ||
      perms.includes('expenses:salaries') ||
      perms.includes('salaries')
    );
  }, [user]);

  const [subTab, setSubTab] = useState<TrackerTab>('overview');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [pendingUpi, setPendingUpi] = useState<PendingUpiPrompt | null>(null);

  // Filters
  const [properties, setProperties] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedProperty, setSelectedProperty] = useState<string>('');
  const [filterMonth, setFilterMonth] = useState<string>(new Date().toISOString().slice(0, 7));
  const [useCustomDates, setUseCustomDates] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [searchText, setSearchText] = useState('');

  // State Data
  const [dashboard, setDashboard] = useState<any>(null);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [recurringRules, setRecurringRules] = useState<any[]>([]);
  const [staffTracker, setStaffTracker] = useState<{ summary: any; staff: any[] }>({
    summary: {},
    staff: [],
  });
  const [providerData, setProviderData] = useState<{
    serviceCategories: string[];
    summary: any;
    providers: any[];
  }>({ serviceCategories: [], summary: {}, providers: [] });
  const [unifiedPayments, setUnifiedPayments] = useState<{ payments: any[]; summary: any }>({
    payments: [],
    summary: {},
  });
  const [reportType, setReportType] = useState<string>('monthly');
  const [reportData, setReportData] = useState<any>(null);

  const buildFilterParams = () => {
    const p: Record<string, any> = {};
    if (selectedProperty) p.propertyId = selectedProperty;
    if (useCustomDates && startDate && endDate) {
      p.startDate = startDate;
      p.endDate = endDate;
    } else if (filterMonth) {
      p.month = filterMonth;
    }
    if (filterCategory) p.categoryId = filterCategory;
    if (filterStatus) p.paymentStatus = filterStatus;
    if (searchText.trim()) p.search = searchText.trim();
    return p;
  };

  const loadAll = async () => {
    if (!canView) return;
    setLoading(true);
    try {
      const propList = await propertyService.getAll().catch(() => []);
      setProperties(Array.isArray(propList) ? propList : []);

      const filterParams = buildFilterParams();
      const [cats, dash, listRes, rules, provRes, payRes, staffRes, rep] = await Promise.all([
        expenseService.listCategories({ includeInactive: true, propertyId: selectedProperty || undefined }),
        expenseService.getDashboard(filterParams),
        expenseService.listExpenses({ ...filterParams, limit: 100 }),
        expenseService.listRecurring(selectedProperty || undefined),
        expenseService.listServiceProviders({
          propertyId: selectedProperty || undefined,
          month: filterMonth,
          status: 'all',
        }),
        expenseService.listUnifiedPayments({
          ...filterParams,
          limit: 50,
        }),
        canAccessSalaries
          ? expenseService
              .getStaffSalaryTracker({
                propertyId: selectedProperty || undefined,
                month: filterMonth,
                status: 'all',
              })
              .catch(() => ({ summary: {}, staff: [] }))
          : Promise.resolve({ summary: {}, staff: [] }),
        expenseService.getReports({ ...filterParams, reportType }),
      ]);

      setCategories(cats || []);
      setDashboard(dash);
      setExpenses(listRes?.expenses || []);
      setRecurringRules(rules || []);
      setProviderData(provRes || { serviceCategories: [], summary: {}, providers: [] });
      setUnifiedPayments(payRes || { payments: [], summary: {} });
      setStaffTracker(staffRes || { summary: {}, staff: [] });
      setReportData(rep);
    } catch (err: any) {
      setToast(err?.response?.data?.error || err?.message || 'Failed to load Expense Tracker.');
    } finally {
      setLoading(false);
    }
  };

  useIonViewWillEnter(() => {
    loadAll();
  });

  useEffect(() => {
    loadAll();
  }, [
    selectedProperty,
    filterMonth,
    useCustomDates,
    startDate,
    endDate,
    filterCategory,
    filterStatus,
    reportType,
  ]);

  if (!canView) {
    return (
      <IonPage className="admin-expenses">
        <IonHeader>
          <IonToolbar className="exp-toolbar">
            <IonButtons slot="start">
              <IonBackButton defaultHref="/admin/dashboard" />
            </IonButtons>
            <IonTitle>Finance • Expense Tracker</IonTitle>
          </IonToolbar>
        </IonHeader>
        <IonContent className="exp-content">
          <div className="exp-container" style={{ textAlign: 'center', paddingTop: '48px' }}>
            <IonIcon icon={shieldCheckmarkOutline} style={{ fontSize: '42px', color: '#326d75' }} />
            <h3 style={{ marginTop: '12px' }}>Access Restricted</h3>
            <p style={{ color: '#64748b', fontSize: '13.5px' }}>
              Expense Tracker is accessible only to authorized PG Owners and permitted Staff.
            </p>
          </div>
        </IonContent>
      </IonPage>
    );
  }

  const kpis = dashboard?.kpis || {};
  const financial = dashboard?.financialOverview || {};
  const sectionTotals = dashboard?.sectionTotals || {};
  const maxTrend = Math.max(
    1,
    ...(dashboard?.monthlyTrend || []).map((t: any) => Number(t.totalAmount || 0))
  );
  const maxCat = Math.max(
    1,
    ...(dashboard?.categoryBreakdown || []).map((c: any) => Number(c.totalAmount || 0))
  );

  const TABS: Array<{ key: TrackerTab; label: string }> = [
    { key: 'overview', label: '1. Overview' },
    ...(canAccessSalaries ? [{ key: 'staff' as TrackerTab, label: `2. Staff (${staffTracker.staff?.filter((s) => s.isActive).length || 0})` }] : []),
    { key: 'providers', label: `3. Providers (${providerData.providers?.filter((p) => p.isActive).length || 0})` },
    { key: 'bills', label: '4. Bills & Utilities' },
    { key: 'other', label: '5. Other Expenses' },
    {
      key: 'payments',
      label: `6. Payments${kpis.pendingUpiCount ? ` (${kpis.pendingUpiCount} UPI)` : ''}`,
    },
    { key: 'reports', label: '7. Monthly Reports' },
    { key: 'settings', label: '8. Settings' },
  ];

  return (
    <IonPage className="admin-expenses">
      <IonHeader>
        <IonToolbar className="exp-toolbar">
          <IonButtons slot="start">
            <IonBackButton defaultHref="/admin/dashboard" />
          </IonButtons>
          <IonTitle>Finance • Expense Tracker</IonTitle>
          <IonButtons slot="end">
            <IonButton onClick={loadAll} aria-label="Refresh">
              <IonIcon icon={refreshOutline} />
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      <IonContent className="exp-content">
        <div className="exp-container">
          {/* 8 Section Subtabs */}
          <div className="exp-subtabs">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                className={`exp-subtab-btn ${subTab === t.key ? 'is-active' : ''}`}
                onClick={() => setSubTab(t.key)}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Global Pending UPI Banner */}
          {Number(kpis.pendingUpiCount || 0) > 0 && subTab !== 'payments' && (
            <div
              className="exp-card"
              style={{
                background: '#eef2ff',
                borderColor: '#c7d2fe',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '10px',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ fontSize: '12.5px', color: '#3730a3', fontWeight: 700 }}>
                <IonIcon icon={flashOutline} /> {kpis.pendingUpiCount} UPI payment(s) awaiting UTR / proof confirmation.
              </div>
              <button
                type="button"
                className="exp-btn-orange"
                onClick={() => setSubTab('payments')}
              >
                Review & Confirm UTR
              </button>
            </div>
          )}

          {/* Shared Filter Bar (Overview, Bills, Other, Payments, Reports) */}
          {['overview', 'bills', 'other', 'payments', 'reports', 'settings'].includes(subTab) && (
            <div className="exp-card">
              <div className="exp-filter-grid">
                <div className="exp-field">
                  <label>PG / Property</label>
                  <select
                    value={selectedProperty}
                    onChange={(e) => setSelectedProperty(e.target.value)}
                  >
                    <option value="">All Properties (Consolidated)</option>
                    {properties.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                {!useCustomDates ? (
                  <div className="exp-field">
                    <label>Month</label>
                    <input
                      type="month"
                      value={filterMonth}
                      onChange={(e) => setFilterMonth(e.target.value)}
                    />
                  </div>
                ) : (
                  <>
                    <div className="exp-field">
                      <label>From Date</label>
                      <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                      />
                    </div>
                    <div className="exp-field">
                      <label>To Date</label>
                      <input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                      />
                    </div>
                  </>
                )}

                <div className="exp-field">
                  <label>Category</label>
                  <select
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                  >
                    <option value="">All Categories</option>
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="exp-field">
                  <label>Status</label>
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                  >
                    <option value="">All Statuses</option>
                    <option value="Paid">Paid</option>
                    <option value="Partially Paid">Partially Paid</option>
                    <option value="Pending">Pending</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px', flexWrap: 'wrap', gap: '8px' }}>
                <button
                  type="button"
                  className="exp-btn-secondary"
                  onClick={() => setUseCustomDates(!useCustomDates)}
                >
                  {useCustomDates ? 'Use Month Picker' : 'Use Custom Date Range'}
                </button>
                {(subTab === 'bills' || subTab === 'other') && (
                  <div style={{ display: 'flex', gap: '6px', flex: '1 1 200px', maxWidth: '300px' }}>
                    <input
                      type="text"
                      placeholder="Search title, vendor, account..."
                      value={searchText}
                      onChange={(e) => setSearchText(e.target.value)}
                      style={{ flex: 1, border: '1px solid #d5e0dd', borderRadius: '10px', padding: '6px 10px', fontSize: '12px' }}
                    />
                    <button type="button" className="exp-btn-secondary" onClick={loadAll}>
                      Search
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SECTION 1: OVERVIEW */}
          {subTab === 'overview' && (
            <div>
              {/* 6 Summary Cards */}
              <div className="exp-kpi-grid">
                <div className="exp-kpi-card">
                  <span className="exp-kpi-label">Total This Month</span>
                  <strong className="exp-kpi-value">{MONEY(kpis.totalExpenses)}</strong>
                  <span className="exp-kpi-sub">{kpis.expenseCount || 0} recorded entries</span>
                </div>
                <div className="exp-kpi-card exp-kpi-card--paid">
                  <span className="exp-kpi-label">Total Paid</span>
                  <strong className="exp-kpi-value" style={{ color: '#15803d' }}>
                    {MONEY(kpis.totalPaidExpenses)}
                  </strong>
                  <span className="exp-kpi-sub">{kpis.paidCount || 0} paid in full</span>
                </div>
                <div className="exp-kpi-card exp-kpi-card--pending">
                  <span className="exp-kpi-label">Total Pending</span>
                  <strong className="exp-kpi-value" style={{ color: '#c2410c' }}>
                    {MONEY(kpis.totalPendingExpenses)}
                  </strong>
                  <span className="exp-kpi-sub">{kpis.pendingCount || 0} unpaid</span>
                </div>
                <div className="exp-kpi-card exp-kpi-card--partial">
                  <span className="exp-kpi-label">Partially Paid</span>
                  <strong className="exp-kpi-value" style={{ color: '#b45309' }}>
                    {MONEY(kpis.totalPartiallyPaidRemaining)}
                  </strong>
                  <span className="exp-kpi-sub">
                    {MONEY(kpis.totalPartiallyPaidAmount)} paid ({kpis.partiallyPaidCount || 0})
                  </span>
                </div>
                <div className="exp-kpi-card">
                  <span className="exp-kpi-label">Upcoming Due (7d)</span>
                  <strong className="exp-kpi-value">{MONEY(kpis.upcomingPaymentsAmount)}</strong>
                  <span className="exp-kpi-sub">{kpis.upcomingPaymentsCount || 0} upcoming bills</span>
                </div>
                <div className="exp-kpi-card exp-kpi-card--pending">
                  <span className="exp-kpi-label">Overdue Payments</span>
                  <strong className="exp-kpi-value" style={{ color: '#b91c1c' }}>
                    {MONEY(kpis.overduePaymentsAmount)}
                  </strong>
                  <span className="exp-kpi-sub">{kpis.overduePaymentsCount || 0} overdue</span>
                </div>
              </div>

              {/* Financial Overview Banner */}
              <div className="exp-surplus-banner">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  <strong style={{ fontSize: '14px' }}>Financial Overview ({financial.month || filterMonth})</strong>
                  <span style={{ fontSize: '11px', background: 'rgba(255,255,255,0.16)', padding: '3px 9px', borderRadius: '999px' }}>
                    GST/Tax Tracked Separately: {MONEY(financial.gstTaxRecordsTotal)}
                  </span>
                </div>
                <div className="exp-surplus-grid">
                  <div className="exp-surplus-box">
                    <span>Rent Income</span>
                    <strong>{MONEY(financial.totalRentIncome)}</strong>
                  </div>
                  <div className="exp-surplus-box">
                    <span>Recorded Expenses</span>
                    <strong>{MONEY(financial.totalRecordedExpenses)}</strong>
                  </div>
                  <div className="exp-surplus-box">
                    <span>Operating Surplus</span>
                    <strong style={{ color: (financial.operatingSurplus ?? 0) >= 0 ? '#bbf7d0' : '#fecaca' }}>
                      {MONEY(financial.operatingSurplus)}
                    </strong>
                  </div>
                </div>
                <p className="exp-disclaimer">
                  {financial.disclaimer ||
                    'Operating Surplus = Recorded Rent Income − Recorded Expenses. Operational estimate only, not final accounting profit or statutory tax liability.'}
                </p>
              </div>

              {/* Section-Wise Spend Breakdown */}
              <div className="exp-section-pills">
                <button
                  type="button"
                  className="exp-mini-stat"
                  style={{ textAlign: 'left', cursor: 'pointer' }}
                  onClick={() => canAccessSalaries && setSubTab('staff')}
                >
                  <span>Staff Salaries</span>
                  <strong>{MONEY(sectionTotals.staff_salary)}</strong>
                </button>
                <button
                  type="button"
                  className="exp-mini-stat"
                  style={{ textAlign: 'left', cursor: 'pointer' }}
                  onClick={() => setSubTab('providers')}
                >
                  <span>Service Providers</span>
                  <strong>{MONEY(sectionTotals.service_provider)}</strong>
                </button>
                <button
                  type="button"
                  className="exp-mini-stat"
                  style={{ textAlign: 'left', cursor: 'pointer' }}
                  onClick={() => setSubTab('bills')}
                >
                  <span>Bills & Utilities</span>
                  <strong>{MONEY(sectionTotals.utility_bill)}</strong>
                </button>
                <button
                  type="button"
                  className="exp-mini-stat"
                  style={{ textAlign: 'left', cursor: 'pointer' }}
                  onClick={() => setSubTab('other')}
                >
                  <span>Other Expenses</span>
                  <strong>{MONEY(sectionTotals.other)}</strong>
                </button>
              </div>

              {/* 6-Month Expense Trend */}
              <div className="exp-card">
                <h4 style={{ margin: '0 0 6px', fontSize: '14px', fontWeight: 800 }}>
                  6-Month Expense Trend
                </h4>
                <div className="exp-chart-bars">
                  {(dashboard?.monthlyTrend || []).map((t: any, idx: number, arr: any[]) => {
                    const pct = Math.max(4, Math.round((Number(t.totalAmount || 0) / maxTrend) * 95));
                    return (
                      <div className="exp-chart-col" key={t.month}>
                        <span className="exp-chart-amount">
                          {t.totalAmount >= 1000 ? `₹${Math.round(t.totalAmount / 1000)}k` : MONEY(t.totalAmount)}
                        </span>
                        <div
                          className={`exp-chart-bar ${idx === arr.length - 1 ? 'exp-chart-bar--highlight' : ''}`}
                          style={{ height: `${pct}%` }}
                        />
                        <span className="exp-chart-month">{t.month.slice(5)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Category-wise Breakdown */}
              <div className="exp-card">
                <h4 style={{ margin: '0 0 10px', fontSize: '14px', fontWeight: 800 }}>
                  Category-Wise Breakdown
                </h4>
                {(dashboard?.categoryBreakdown || []).length === 0 ? (
                  <p style={{ margin: 0, fontSize: '12px', color: '#64748b' }}>No expenses in this period.</p>
                ) : (
                  dashboard.categoryBreakdown.map((c: any) => (
                    <div className="exp-cat-row" key={c.categoryId}>
                      <div className="exp-cat-row__top">
                        <span>{c.name} ({c.count})</span>
                        <span>{MONEY(c.totalAmount)}</span>
                      </div>
                      <div className="exp-cat-track">
                        <div
                          className="exp-cat-fill"
                          style={{ width: `${Math.round((Number(c.totalAmount) / maxCat) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Consolidated PG Breakdown */}
              {(dashboard?.propertyBreakdown || []).length > 0 && (
                <div className="exp-card">
                  <h4 style={{ margin: '0 0 10px', fontSize: '14px', fontWeight: 800 }}>
                    PG-Wise Expense Summary
                  </h4>
                  <div className="exp-table-wrap">
                    <table className="exp-table">
                      <thead>
                        <tr>
                          <th>PG / Property</th>
                          <th>Count</th>
                          <th>Total</th>
                          <th>Paid</th>
                          <th>Remaining</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dashboard.propertyBreakdown.map((pb: any) => (
                          <tr key={pb.propertyId}>
                            <td><strong>{pb.propertyName}</strong></td>
                            <td>{pb.count}</td>
                            <td>{MONEY(pb.totalAmount)}</td>
                            <td style={{ color: '#15803d', fontWeight: 700 }}>{MONEY(pb.paidAmount)}</td>
                            <td style={{ color: '#c2410c', fontWeight: 700 }}>{MONEY(pb.remainingAmount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SECTION 2: STAFF MANAGEMENT */}
          {subTab === 'staff' && canAccessSalaries && (
            <ExpenseStaffTab
              properties={properties}
              selectedProperty={selectedProperty}
              filterMonth={filterMonth}
              canManage={canManage}
              staffTracker={staffTracker}
              onReload={loadAll}
              onToast={(m) => setToast(m)}
              onLaunchUpi={(prompt) => setPendingUpi(prompt)}
            />
          )}

          {/* SECTION 3: SERVICE PROVIDERS */}
          {subTab === 'providers' && (
            <ExpenseProvidersTab
              properties={properties}
              selectedProperty={selectedProperty}
              canManage={canManage}
              providerData={providerData}
              onReload={loadAll}
              onToast={(m) => setToast(m)}
              onLaunchUpi={(prompt) => setPendingUpi(prompt)}
            />
          )}

          {/* SECTIONS 4, 5, 6: BILLS & UTILITIES / OTHER EXPENSES / UNIFIED PAYMENTS */}
          {(subTab === 'bills' || subTab === 'other' || subTab === 'payments') && (
            <ExpenseBillsAndOtherTab
              mode={subTab}
              properties={properties}
              categories={categories}
              selectedProperty={selectedProperty}
              filterMonth={filterMonth}
              canManage={canManage}
              expenses={expenses}
              unifiedPayments={unifiedPayments}
              onReload={loadAll}
              onToast={(m) => setToast(m)}
              onLaunchUpi={(prompt) => setPendingUpi(prompt)}
            />
          )}

          {/* SECTION 7: MONTHLY & YEARLY REPORTS */}
          {subTab === 'reports' && (
            <div>
              <div className="exp-card">
                <div className="exp-filter-grid" style={{ marginBottom: '12px' }}>
                  <div className="exp-field">
                    <label>Report View</label>
                    <select value={reportType} onChange={(e) => setReportType(e.target.value)}>
                      <option value="monthly">Monthly Expense Report</option>
                      <option value="yearly">Yearly Expense Report</option>
                      <option value="property">Property-Wise Report</option>
                      {canAccessSalaries && <option value="staff-salary">Staff Salary Report</option>}
                      <option value="service-provider">Service Provider Report</option>
                      <option value="utility-bill">Utility Bill Report</option>
                      <option value="category">Category-Wise Report</option>
                      <option value="pending-overdue">Pending & Overdue Report</option>
                      <option value="daily">Daily Expense Report</option>
                    </select>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="exp-btn-orange"
                    onClick={() =>
                      expenseService.downloadReport('excel', { ...buildFilterParams(), reportType })
                    }
                  >
                    <IonIcon icon={downloadOutline} /> Export Excel (.xlsx)
                  </button>
                  <button
                    type="button"
                    className="exp-btn-secondary"
                    onClick={() =>
                      expenseService.downloadReport('csv', { ...buildFilterParams(), reportType })
                    }
                  >
                    <IonIcon icon={downloadOutline} /> Export CSV (.csv)
                  </button>
                </div>
              </div>

              <div className="exp-card">
                <h4 style={{ margin: '0 0 10px', fontSize: '14px', fontWeight: 800 }}>
                  <IonIcon icon={barChartOutline} /> Report Summary ({reportData?.summaryRows?.length || 0} groups)
                </h4>
                <div className="exp-table-wrap">
                  <table className="exp-table">
                    <thead>
                      <tr>
                        <th>Group</th>
                        <th>Entries</th>
                        <th>Total</th>
                        <th>Paid</th>
                        <th>Remaining</th>
                        <th>GST/Tax Separate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(reportData?.summaryRows || []).map((r: any) => (
                        <tr key={r.group}>
                          <td><strong>{r.group}</strong></td>
                          <td>{r.count}</td>
                          <td>{MONEY(r.totalAmount)}</td>
                          <td style={{ color: '#15803d', fontWeight: 700 }}>{MONEY(r.amountPaid)}</td>
                          <td style={{ color: '#c2410c', fontWeight: 700 }}>{MONEY(r.remainingAmount)}</td>
                          <td>{MONEY(r.taxRecordsAmount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 8: EXPENSE SETTINGS & REMINDERS */}
          {subTab === 'settings' && (
            <ExpenseSettingsTab
              properties={properties}
              categories={categories}
              recurringRules={recurringRules}
              selectedProperty={selectedProperty}
              canManage={canManage}
              onReload={loadAll}
              onToast={(m) => setToast(m)}
            />
          )}
        </div>

        {/* SHARED UPI INTENT CONFIRMATION MODAL */}
        <UpiConfirmModal
          pending={pendingUpi}
          onClose={() => setPendingUpi(null)}
          onCompleted={async (msg) => {
            setPendingUpi(null);
            setToast(msg);
            await loadAll();
          }}
          onError={(msg) => setToast(msg)}
        />

        <IonLoading isOpen={loading} message="Syncing Expense Tracker..." duration={15000} />
        <IonToast
          isOpen={Boolean(toast)}
          message={toast || ''}
          duration={3500}
          onDidDismiss={() => setToast(null)}
        />
      </IonContent>
    </IonPage>
  );
};

export default AdminExpenses;
