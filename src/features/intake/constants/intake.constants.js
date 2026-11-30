export const TOKEN_STATUS_BADGE_VARIANT = Object.freeze({
  BOOKED: 'info',
  ARRIVED: 'warning',
  WEIGHED: 'warning',
  GRN_ISSUED: 'success',
  COMPLETED: 'success',
  CANCELLED: 'error',
  EXPIRED: 'neutral',
  NO_SHOW: 'neutral'
});

export const GRN_PAYMENT_BADGE_VARIANT = Object.freeze({
  UNPAID: 'warning',
  PARTIALLY_PAID: 'info',
  PAID: 'success'
});

export const GRADE_OPTIONS = Object.freeze([
  { value: 'GRADE_A', label: 'Grade A' },
  { value: 'GRADE_B', label: 'Grade B' },
  { value: 'GRADE_C', label: 'Grade C' },
  { value: 'ORGANIC', label: 'Organic' },
  { value: 'EXPORT', label: 'Export Quality' }
]);
