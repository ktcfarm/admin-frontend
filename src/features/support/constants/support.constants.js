export const TICKET_STATUS_BADGE_VARIANT = Object.freeze({
  OPEN: 'warning',
  IN_PROGRESS: 'info',
  RESOLVED: 'success',
  CLOSED: 'neutral'
});

export const TICKET_STATUS_OPTIONS = Object.freeze([
  'ALL',
  'OPEN',
  'IN_PROGRESS',
  'RESOLVED',
  'CLOSED'
]);

export const TICKET_CATEGORY_OPTIONS = Object.freeze([
  'ALL',
  'PAYOUT_ESCROW',
  'WEIGHBRIDGE_GRN',
  'ORDER_DELIVERY',
  'KYC_ACCOUNT',
  'OTHER'
]);
