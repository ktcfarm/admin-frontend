export const PAYOUT_STATUS_BADGE_VARIANT = Object.freeze({
  INITIATED: 'warning',
  PROCESSING: 'info',
  SUCCESS: 'success',
  FAILED: 'error'
});

export const PAYOUT_METHODS = Object.freeze([
  'BANK_TRANSFER',
  'MANUAL_UPI',
  'CASH'
]);
