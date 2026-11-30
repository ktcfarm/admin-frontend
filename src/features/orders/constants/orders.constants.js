export const ORDER_STATUS_BADGE_VARIANT = Object.freeze({
  PLACED: 'warning',
  CONFIRMED: 'info',
  PACKED: 'info',
  OUT_FOR_DELIVERY: 'warning',
  DELIVERED: 'success',
  CANCELLED: 'error',
  RETURNED: 'neutral'
});

export const PAYMENT_STATUS_BADGE_VARIANT = Object.freeze({
  PENDING: 'warning',
  COLLECTED: 'success',
  FAILED: 'error',
  REFUNDED: 'neutral'
});

export const ORDER_STATUS_FILTER_OPTIONS = Object.freeze([
  'ALL',
  'PLACED',
  'CONFIRMED',
  'PACKED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED'
]);
