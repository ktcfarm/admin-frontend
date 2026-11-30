import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ordersApi } from '../api/orders.api.js';
import { queryKeys } from '../../../core/query/query-keys.js';
import { useAuthStore } from '../../../core/auth/auth.store.js';
import { useUiStore } from '../../../core/ui/ui.store.js';
import { usePermission } from '../../../core/rbac/usePermission.js';
import { ACTIONS } from '../../../core/rbac/actions.js';
import { useCopy } from '../../../core/constants/index.js';
import { useUrlQueryState } from '../../../shared/hooks/index.js';

export const ORDERS_URL_DEFAULTS = Object.freeze({
  page: 1,
  limit: 20,
  search: '',
  status: 'ALL',
  hubId: '',
  dateFrom: '',
  dateTo: ''
});

export function useOrdersUrlState() {
  return useUrlQueryState(ORDERS_URL_DEFAULTS);
}

export function useOrdersList(params) {
  const canView = usePermission(ACTIONS.ORDER.VIEW);
  const activeRole = useAuthStore((state) => state.activeRole);
  const activeHubId = useAuthStore((state) => state.activeHubId);

  const queryFilters = {
    page: params.page,
    limit: params.limit,
    ...(params.status && params.status !== 'ALL' ? { status: params.status } : {}),
    ...(params.search ? { search: params.search } : {}),
    ...(params.dateFrom ? { dateFrom: params.dateFrom } : {}),
    ...(params.dateTo ? { dateTo: params.dateTo } : {}),
    ...(params.hubId
      ? { hubId: params.hubId }
      : (activeRole === 'HUB_MANAGER' || activeRole === 'STORE_OPERATOR') &&
          activeHubId
        ? { hubId: activeHubId }
        : {})
  };

  return useQuery({
    queryKey: queryKeys.orders.list({ ...queryFilters, activeRole }),
    queryFn: () => ordersApi.listOrders(queryFilters),
    enabled: Boolean(canView)
  });
}

export function useOrderDetail(orderId, enabled = true) {
  const canView = usePermission(ACTIONS.ORDER.VIEW);

  return useQuery({
    queryKey: queryKeys.orders.detail(orderId),
    queryFn: () => ordersApi.getOrderDetail(orderId),
    enabled: Boolean(canView && enabled && orderId)
  });
}

export function useUpdateOrderStatus(options = {}) {
  const queryClient = useQueryClient();
  const addToast = useUiStore((state) => state.addToast);
  const copy = useCopy();

  return useMutation({
    mutationFn: ({ orderId, payload }) =>
      ordersApi.updateOrderStatus(orderId, payload),
    onSuccess: (updatedOrder, variables, context) => {
      if (updatedOrder?.id) {
        queryClient.setQueryData(
          queryKeys.orders.detail(updatedOrder.id),
          updatedOrder
        );
      }
      queryClient.invalidateQueries({
        queryKey: queryKeys.orders.detail(variables.orderId)
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.orders.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
      addToast({
        type: 'success',
        title: copy.orders.toasts.updatedTitle,
        message: copy.orders.toasts.updatedMessage
      });
      options.onSuccess?.(updatedOrder, variables, context);
    },
    onError: (error, variables, context) => {
      addToast({
        type: 'error',
        title: copy.orders.toasts.actionFailedTitle,
        message: error.message
      });
      options.onError?.(error, variables, context);
    }
  });
}
