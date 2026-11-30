import { httpClient } from '../../../core/http/http.factory.js';

export const payoutsApi = {
  listPayouts: async (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([k, v]) =>
          v !== undefined &&
          v !== null &&
          v !== '' &&
          !(k === 'status' && v === 'ALL')
      )
    );
    const res = await httpClient.get('/payouts', { params: cleanParams });
    const payload = res?.data ?? res ?? {};
    return {
      items: payload.items ?? payload.payouts ?? [],
      meta: payload.meta ?? {
        page: params.page || 1,
        limit: params.limit || 20,
        total: 0,
        totalPages: 1
      },
      summary: payload.summary ?? {
        totalPendingEscrow: 0,
        pendingCount: 0,
        totalSettledAmount: 0,
        settledCount: 0
      }
    };
  },

  settlePayout: async (payoutId, payload) => {
    const res = await httpClient.patch(`/payouts/${payoutId}/settle`, payload);
    return res?.data ?? res;
  }
};
