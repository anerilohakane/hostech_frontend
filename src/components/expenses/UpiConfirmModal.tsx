import React, { useState } from 'react';
import { IonIcon, IonModal } from '@ionic/react';
import {
  checkmarkCircleOutline,
  closeCircleOutline,
  closeOutline,
  openOutline,
  shieldCheckmarkOutline,
} from 'ionicons/icons';
import { expenseService } from '../../services';
import {
  extractErrorMessage,
  launchUpiIntentUrl,
  MONEY,
  PendingUpiPrompt,
} from './expenseTypes';

interface Props {
  pending: PendingUpiPrompt | null;
  onClose: () => void;
  onCompleted: (msg: string) => Promise<void> | void;
  onError: (msg: string) => void;
}

export const UpiConfirmModal: React.FC<Props> = ({
  pending,
  onClose,
  onCompleted,
  onError,
}) => {
  const [utr, setUtr] = useState('');
  const [notes, setNotes] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleConfirm = async (action: 'confirm' | 'fail') => {
    if (!pending) return;
    if (action === 'confirm' && !utr.trim() && !proofFile) {
      onError('Enter the 12-digit UPI UTR / reference number or upload payment proof screenshot.');
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append(
        'payload',
        JSON.stringify({
          action,
          paymentReference: utr.trim(),
          notes: notes.trim(),
        })
      );
      if (proofFile) {
        fd.append('proof', proofFile);
      }
      await expenseService.confirmPayment(pending.paymentId, fd);
      setUtr('');
      setNotes('');
      setProofFile(null);
      await onCompleted(
        action === 'confirm'
          ? `UPI payment of ${MONEY(pending.amount)} confirmed cleanly!`
          : 'Pending UPI transaction marked as Failed.'
      );
    } catch (err) {
      onError(extractErrorMessage(err, 'Failed to update UPI payment status.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <IonModal isOpen={Boolean(pending)} onDidDismiss={onClose}>
      {pending && (
        <div className="exp-modal-sheet">
          <div className="exp-modal-header">
            <div>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}>
                Confirm UPI Payment
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '11.5px', color: '#64748b' }}>
                {pending.title} • {pending.payeeName}
              </p>
            </div>
            <button
              type="button"
              className="exp-btn-secondary"
              onClick={onClose}
              aria-label="Close"
            >
              <IonIcon icon={closeOutline} />
            </button>
          </div>

          <div
            style={{
              background: '#fffbeb',
              border: '1px solid #fde68a',
              borderRadius: '12px',
              padding: '12px',
              marginBottom: '14px',
              fontSize: '12px',
              color: '#92400e',
              lineHeight: 1.45,
            }}
          >
            <strong style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
              <IonIcon icon={shieldCheckmarkOutline} /> Status is currently PENDING
            </strong>
            Opening a UPI app does <strong>not</strong> mark this payment as Paid. After completing the
            transfer of <strong>{MONEY(pending.amount)}</strong> to <code>{pending.payeeUpiId}</code>,
            enter the UTR / Reference or attach proof below to confirm.
          </div>

          <div className="exp-amounts-strip" style={{ marginBottom: '12px' }}>
            <div>
              <span>Amount</span>
              <strong>{MONEY(pending.amount)}</strong>
            </div>
            <div>
              <span>Payee UPI ID</span>
              <strong style={{ fontSize: '11.5px', wordBreak: 'break-all' }}>{pending.payeeUpiId}</strong>
            </div>
            <div>
              <span>App Tx Ref</span>
              <strong style={{ fontSize: '11px', wordBreak: 'break-all' }}>{pending.transactionRef}</strong>
            </div>
          </div>

          <div style={{ marginBottom: '12px' }}>
            <button
              type="button"
              className="exp-btn-secondary"
              style={{ width: '100%', justifyContent: 'center' }}
              onClick={() => launchUpiIntentUrl(pending.upiUri)}
            >
              <IonIcon icon={openOutline} /> Open Installed UPI App Again
            </button>
          </div>

          <div className="exp-field" style={{ marginBottom: '10px' }}>
            <label>UPI UTR / Transaction Reference Number *</label>
            <input
              type="text"
              placeholder="e.g. 435612987654"
              value={utr}
              onChange={(e) => setUtr(e.target.value)}
            />
          </div>

          <div className="exp-field" style={{ marginBottom: '10px' }}>
            <label>Attach Payment Screenshot / Proof (Optional if UTR entered)</label>
            <input
              type="file"
              accept="image/*,application/pdf"
              onChange={(e) => setProofFile(e.target.files?.[0] || null)}
            />
          </div>

          <div className="exp-field" style={{ marginBottom: '14px' }}>
            <label>Confirmation Notes (Optional)</label>
            <input
              type="text"
              placeholder="Paid via PhonePe / GPay"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="exp-modal-footer-sticky" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <button
              type="button"
              className="exp-btn-secondary"
              style={{ justifyContent: 'center', color: '#b91c1c', borderColor: '#fecaca' }}
              disabled={submitting}
              onClick={() => handleConfirm('fail')}
            >
              <IonIcon icon={closeCircleOutline} /> Payment Failed / Cancelled
            </button>
            <button
              type="button"
              className="exp-btn-primary"
              disabled={submitting}
              onClick={() => handleConfirm('confirm')}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <IonIcon icon={checkmarkCircleOutline} />
                {submitting ? 'Confirming...' : 'Confirm Paid'}
              </span>
            </button>
          </div>
        </div>
      )}
    </IonModal>
  );
};
