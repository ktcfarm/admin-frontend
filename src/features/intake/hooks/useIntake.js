import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { intakeApi } from '../api/intake.api.js';
import { queryKeys } from '../../../core/query/query-keys.js';
import { useAuthStore } from '../../../core/auth/auth.store.js';
import { useUiStore } from '../../../core/ui/ui.store.js';
import { usePermission } from '../../../core/rbac/usePermission.js';
import { ACTIONS } from '../../../core/rbac/actions.js';
import { useCopy } from '../../../core/constants/index.js';
import { useUrlQueryState } from '../../../shared/hooks/index.js';

export const INTAKE_URL_DEFAULTS = Object.freeze({
  tab: 'tokens',
  page: 1,
  limit: 20,
  search: '',
  status: 'BOOKED',
  paymentStatus: 'ALL',
  hubId: ''
});

export function useIntakeUrlState() {
  return useUrlQueryState(INTAKE_URL_DEFAULTS);
}

export function useIntakeTokens(params) {
  const canView = usePermission(ACTIONS.GRN.VIEW);
  const activeRole = useAuthStore((state) => state.activeRole);
  const activeHubId = useAuthStore((state) => state.activeHubId);

  const queryFilters = {
    page: params.page,
    limit: params.limit,
    status: params.status || 'BOOKED',
    ...(params.search ? { search: params.search } : {}),
    ...(params.hubId
      ? { hubId: params.hubId }
      : activeHubId
        ? { hubId: activeHubId }
        : {})
  };

  return useQuery({
    queryKey: queryKeys.intake.tokens({ ...queryFilters, activeRole }),
    queryFn: () => intakeApi.listTokens(queryFilters),
    enabled: Boolean(canView) && params.tab === 'tokens'
  });
}

export function useIntakeGrns(params) {
  const canView = usePermission(ACTIONS.GRN.VIEW);
  const activeRole = useAuthStore((state) => state.activeRole);
  const activeHubId = useAuthStore((state) => state.activeHubId);

  const queryFilters = {
    page: params.page,
    limit: params.limit,
    paymentStatus: params.paymentStatus || 'ALL',
    ...(params.search ? { search: params.search } : {}),
    ...(params.hubId
      ? { hubId: params.hubId }
      : activeHubId
        ? { hubId: activeHubId }
        : {})
  };

  return useQuery({
    queryKey: queryKeys.intake.grns({ ...queryFilters, activeRole }),
    queryFn: () => intakeApi.listGrns(queryFilters),
    enabled: Boolean(canView) && params.tab === 'grns'
  });
}

export function useIssueGrn(options = {}) {
  const queryClient = useQueryClient();
  const addToast = useUiStore((state) => state.addToast);
  const copy = useCopy();

  return useMutation({
    mutationFn: ({ tokenId, payload }) => intakeApi.issueGrn(tokenId, payload),
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.intake.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.payouts.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.crops.all });
      addToast({
        type: 'success',
        title: copy.intake.toasts.issuedTitle,
        message: `${copy.intake.toasts.issuedPrefix} ${data?.grnNumber || ''}`.trim()
      });
      options.onSuccess?.(data, variables, context);
    },
    onError: (error, variables, context) => {
      addToast({
        type: 'error',
        title: copy.intake.toasts.actionFailedTitle,
        message: error.message
      });
      options.onError?.(error, variables, context);
    }
  });
}
