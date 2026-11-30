import { httpClient } from '../../../core/http/http.factory.js';

export const ordersApi = {
  listOrders: async (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([k, v]) =>
          v !== undefined &&
          v !== null &&
          v !== '' &&
          !(k === 'status' && v === 'ALL')
      )
    );
    const res = await httpClient.get('/orders', { params: cleanParams });
    const payload = res?.data ?? res ?? {};
    return {
      items: payload.items ?? [],
      meta: payload.meta ?? {
        page: params.page || 1,
        limit: params.limit || 20,
        total: 0,
        totalPages: 1
      },
      summary: payload.summary ?? {
        totalCount: 0,
        placedCount: 0,
        confirmedCount: 0,
        packedCount: 0,
        outForDeliveryCount: 0,
        activeCount: 0,
        deliveredCount: 0,
        cancelledCount: 0
      }
    };
  },

  getOrderDetail: async (orderId) => {
    const res = await httpClient.get(`/orders/${orderId}`);
    const payload = res?.data ?? res ?? {};
    return payload.order ?? payload;
  },

  updateOrderStatus: async (orderId, payload) => {
    const res = await httpClient.patch(`/orders/${orderId}/status`, payload);
    const data = res?.data ?? res ?? {};
    return data.order ?? data;
  }
};
