import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supportApi } from '../api/support.api.js';
import { queryKeys } from '../../../core/query/query-keys.js';
import { useAuthStore } from '../../../core/auth/auth.store.js';
import { useUiStore } from '../../../core/ui/ui.store.js';
import { usePermission } from '../../../core/rbac/usePermission.js';
import { ACTIONS } from '../../../core/rbac/actions.js';
import { useCopy } from '../../../core/constants/index.js';
import { useUrlQueryState } from '../../../shared/hooks/index.js';

export const SUPPORT_URL_DEFAULTS = Object.freeze({
  page: 1,
  limit: 20,
  search: '',
  status: 'ALL',
  category: 'ALL',
  hubId: ''
});

export function useSupportUrlState() {
  return useUrlQueryState(SUPPORT_URL_DEFAULTS);
}

export function useSupportTicketsList(params) {
  const canView = usePermission(ACTIONS.DISPUTE.VIEW);
  const activeRole = useAuthStore((state) => state.activeRole);
  const activeHubId = useAuthStore((state) => state.activeHubId);

  const queryFilters = {
    page: params.page,
    limit: params.limit,
    ...(params.status && params.status !== 'ALL' ? { status: params.status } : {}),
    ...(params.category && params.category !== 'ALL' ? { category: params.category } : {}),
    ...(params.search ? { search: params.search } : {}),
    ...(params.hubId
      ? { hubId: params.hubId }
      : (activeRole === 'HUB_MANAGER' || activeRole === 'STORE_OPERATOR') &&
          activeHubId
        ? { hubId: activeHubId }
        : {})
  };

  return useQuery({
    queryKey: queryKeys.support.list({ ...queryFilters, activeRole }),
    queryFn: () => supportApi.listTickets(queryFilters),
    enabled: Boolean(canView)
  });
}

export function useUpdateSupportTicket({ onSuccess } = {}) {
  const queryClient = useQueryClient();
  const addToast = useUiStore((state) => state.addToast);
  const copy = useCopy();
  const supportCopy = copy.support;

  return useMutation({
    mutationFn: ({ ticketId, payload }) =>
      supportApi.updateTicket(ticketId, payload),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.support.all });
      addToast({
        type: 'success',
        title: supportCopy.toasts.updatedTitle,
        message: supportCopy.toasts.updatedMessage
      });
      onSuccess?.(updated);
    },
    onError: (err) => {
      addToast({
        type: 'error',
        title: supportCopy.toasts.failedTitle,
        message: err?.message || 'Unable to update support ticket.'
      });
    }
  });
}
