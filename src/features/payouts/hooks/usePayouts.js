import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { payoutsApi } from '../api/payouts.api.js';
import { queryKeys } from '../../../core/query/query-keys.js';
import { useAuthStore } from '../../../core/auth/auth.store.js';
import { useUiStore } from '../../../core/ui/ui.store.js';
import { usePermission } from '../../../core/rbac/usePermission.js';
import { ACTIONS } from '../../../core/rbac/actions.js';
import { useCopy } from '../../../core/constants/index.js';
import { useUrlQueryState } from '../../../shared/hooks/index.js';

export const PAYOUTS_URL_DEFAULTS = Object.freeze({
  page: 1,
  limit: 20,
  search: '',
  status: 'ALL',
  hubId: ''
});

export function usePayoutsUrlState() {
  return useUrlQueryState(PAYOUTS_URL_DEFAULTS);
}

export function usePayoutsList(params) {
  const canView = usePermission(ACTIONS.PAYOUT.VIEW);
  const activeRole = useAuthStore((state) => state.activeRole);
  const activeHubId = useAuthStore((state) => state.activeHubId);

  const queryFilters = {
    page: params.page,
    limit: params.limit,
    ...(params.status && params.status !== 'ALL' ? { status: params.status } : {}),
    ...(params.search ? { search: params.search } : {}),
    ...(params.hubId
      ? { hubId: params.hubId }
      : activeRole === 'HUB_MANAGER' && activeHubId
        ? { hubId: activeHubId }
        : {})
  };

  return useQuery({
    queryKey: queryKeys.payouts.list({ ...queryFilters, activeRole }),
    queryFn: () => payoutsApi.listPayouts(queryFilters),
    enabled: Boolean(canView)
  });
}

export function useSettlePayout(options = {}) {
  const queryClient = useQueryClient();
  const addToast = useUiStore((state) => state.addToast);
  const copy = useCopy();

  return useMutation({
    mutationFn: ({ payoutId, payload }) =>
      payoutsApi.settlePayout(payoutId, payload),
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.payouts.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.intake.all });
      addToast({
        type: 'success',
        title: copy.payouts.toasts.settledTitle,
        message:
          data?.remainingAmount > 0.01
            ? copy.payouts.toasts.partialSettledMessage
            : copy.payouts.toasts.settledMessage
      });
      options.onSuccess?.(data, variables, context);
    },
    onError: (error, variables, context) => {
      addToast({
        type: 'error',
        title: copy.payouts.toasts.actionFailedTitle,
        message: error.message
      });
      options.onError?.(error, variables, context);
    }
  });
}
