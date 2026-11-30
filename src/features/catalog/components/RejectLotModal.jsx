import React, { useState } from 'react';
import { Button, Input, Modal } from '../../../shared/components/index.js';

export function RejectLotModal({
  lot,
  lotsCopy,
  actionsCopy,
  isPending,
  onClose,
  onConfirm
}) {
  const [reason, setReason] = useState('');

  return (
    <Modal
      isOpen={Boolean(lot)}
      onClose={onClose}
      size="sm"
      title={lotsCopy.rejectModalTitle}
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose} disabled={isPending}>
            {actionsCopy.cancel}
          </Button>
          <Button
            type="button"
            variant="danger"
            loading={isPending}
            disabled={!reason.trim()}
            onClick={() => onConfirm(lot.id, reason.trim())}
          >
            {actionsCopy.reject}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <p className="text-xs text-gray-600">
          {lot?.lotCode} • {lot?.cropVariety?.name}
        </p>
        <Input
          label={lotsCopy.rejectReasonLabel}
          required
          value={reason}
          placeholder={lotsCopy.rejectReasonPlaceholder}
          onChange={(e) => setReason(e.target.value)}
        />
      </div>
    </Modal>
  );
}

export default RejectLotModal;
