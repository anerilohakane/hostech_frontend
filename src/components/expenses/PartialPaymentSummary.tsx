import React from 'react';
import { MONEY } from './expenseTypes';

interface Props {
  totalAmount: number;
  paidSoFar: number;
  payingNow: number;
  previousPayments?: any[];
  totalLabel?: string;
}

export const PartialPaymentSummary: React.FC<Props> = ({
  totalAmount,
  paidSoFar,
  payingNow,
  previousPayments = [],
  totalLabel = 'Total Payable',
}) => {
  const safeTotal = Math.max(0, Number(totalAmount || 0));
  const safePaid = Math.max(0, Number(paidSoFar || 0));
  const safePaying = Math.max(0, Number.isFinite(payingNow) ? payingNow : 0);
  const currentRemaining = Math.max(0, safeTotal - safePaid);
  const afterThisPayment = Math.max(0, currentRemaining - safePaying);

  return (
    <div style={{ marginBottom: '12px' }}>
      <div className="exp-amounts-strip" style={{ margin: '0 0 8px' }}>
        <div>
          <span>{totalLabel}</span>
          <strong>{MONEY(safeTotal)}</strong>
        </div>
        <div>
          <span>Paid So Far</span>
          <strong style={{ color: '#15803d' }}>{MONEY(safePaid)}</strong>
        </div>
        <div>
          <span>After This Pay</span>
          <strong style={{ color: afterThisPayment > 0 ? '#c2410c' : '#15803d' }}>
            {MONEY(afterThisPayment)}
          </strong>
        </div>
      </div>

      {safePaying > 0 && (
        <div style={{ fontSize: '11.5px', fontWeight: 700, color: afterThisPayment > 0 ? '#b45309' : '#15803d', marginBottom: previousPayments.length > 0 ? '8px' : '0' }}>
          {afterThisPayment > 0
            ? `Partial payment of ${MONEY(safePaying)} — ${MONEY(afterThisPayment)} will remain pending.`
            : `Pays remaining balance in full (${MONEY(safePaying)}).`}
        </div>
      )}

      {previousPayments.length > 0 && (
        <div
          style={{
            background: '#f8faf9',
            border: '1px solid #e5ecea',
            borderRadius: '12px',
            padding: '8px 10px',
          }}
        >
          <strong
            style={{
              display: 'block',
              fontSize: '10.5px',
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              color: '#326d75',
              marginBottom: '6px',
            }}
          >
            Partial Payment History ({previousPayments.length})
          </strong>
          {previousPayments.map((p: any, idx: number) => {
            const status = p.paymentStatus || 'CONFIRMED';
            return (
              <div
                key={p._id || idx}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '11.5px',
                  padding: '4px 0',
                  borderTop: idx > 0 ? '1px solid #eef3f2' : 'none',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <strong style={{ color: '#1e293b' }}>
                    #{previousPayments.length - idx} · {MONEY(p.amount)}
                  </strong>{' '}
                  <span style={{ color: '#64748b' }}>
                    ({p.paymentMethod}
                    {p.paymentDate ? ` · ${new Date(p.paymentDate).toLocaleDateString('en-IN')}` : ''}
                    {p.paymentReference ? ` · Ref: ${p.paymentReference}` : ''})
                  </span>
                </div>
                <span
                  className={`exp-status-pill ${
                    status === 'PENDING'
                      ? 'exp-badge-upi'
                      : status === 'FAILED' || status === 'REVERSED'
                      ? 'exp-badge-overdue'
                      : 'exp-status-pill--paid'
                  }`}
                  style={{ fontSize: '9.5px', padding: '2px 7px' }}
                >
                  {status}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
