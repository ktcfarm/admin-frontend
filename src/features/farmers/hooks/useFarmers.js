import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { farmersApi } from '../api/farmers.api.js';
import { queryKeys } from '../../../core/query/query-keys.js';
import { useAuthStore } from '../../../core/auth/auth.store.js';
import { useUiStore } from '../../../core/ui/ui.store.js';
import { usePermission } from '../../../core/rbac/usePermission.js';
import { ACTIONS } from '../../../core/rbac/actions.js';
import { useCopy } from '../../../core/constants/index.js';
import { useUrlQueryState } from '../../../shared/hooks/index.js';

export const FARMERS_URL_DEFAULTS = Object.freeze({
  page: 1,
  limit: 20,
  search: '',
  kycStatus: 'all',
  assignedHubId: '',
  farmerId: ''
});

export function useFarmersUrlState() {
  return useUrlQueryState(FARMERS_URL_DEFAULTS);
}

export function useFarmersList(params) {
  const canView = usePermission(ACTIONS.FARMER_KYC.VIEW);
  const activeRole = useAuthStore((state) => state.activeRole);
  const activeHubId = useAuthStore((state) => state.activeHubId);

  const queryFilters = {
    page: params.page,
    limit: params.limit,
    ...(params.search ? { search: params.search } : {}),
    ...(params.kycStatus && params.kycStatus !== 'all'
      ? { kycStatus: params.kycStatus }
      : {}),
    ...(params.assignedHubId ? { assignedHubId: params.assignedHubId } : {}),
    ...(!params.assignedHubId && activeRole === 'HUB_MANAGER' && activeHubId
      ? { assignedHubId: activeHubId }
      : {})
  };

  return useQuery({
    queryKey: queryKeys.farmers.list({ ...queryFilters, activeRole }),
    queryFn: () => farmersApi.listFarmers(queryFilters),
    enabled: Boolean(canView)
  });
}

export function useFarmerDetail(farmerId) {
  const canView = usePermission(ACTIONS.FARMER_KYC.VIEW);

  return useQuery({
    queryKey: queryKeys.farmers.detail(farmerId),
    queryFn: () => farmersApi.getFarmerById(farmerId),
    enabled: Boolean(farmerId) && Boolean(canView)
  });
}

export function useUpdateFarmerKycStatus(options = {}) {
  const queryClient = useQueryClient();
  const addToast = useUiStore((state) => state.addToast);
  const copy = useCopy();

  return useMutation({
    mutationFn: ({ farmerId, payload }) =>
      farmersApi.updateKycStatus(farmerId, payload),
    onSuccess: (data, variables, context) => {
      if (variables?.farmerId && data) {
        queryClient.setQueryData(
          queryKeys.farmers.detail(variables.farmerId),
          data
        );
      }
      queryClient.invalidateQueries({ queryKey: queryKeys.farmers.all });
      if (variables?.farmerId) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.farmers.detail(variables.farmerId)
        });
      }
      const isApproved = variables?.payload?.status === 'VERIFIED';
      addToast({
        type: isApproved ? 'success' : 'warning',
        title: isApproved
          ? copy.farmers.toasts.approvedTitle
          : copy.farmers.toasts.rejectedTitle,
        message: isApproved
          ? copy.farmers.toasts.approvedMessage
          : copy.farmers.toasts.rejectedMessage
      });
      options.onSuccess?.(data, variables, context);
    },
    onError: (error, variables, context) => {
      addToast({
        type: 'error',
        title: copy.farmers.toasts.actionFailedTitle,
        message: error.message
      });
      options.onError?.(error, variables, context);
    }
  });
}
