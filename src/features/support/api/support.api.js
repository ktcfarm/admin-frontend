import { httpClient } from '../../../core/http/http.factory.js';

export const supportApi = {
  listTickets: async (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([k, v]) =>
          v !== undefined &&
          v !== null &&
          v !== '' &&
          !(k === 'status' && v === 'ALL') &&
          !(k === 'category' && v === 'ALL')
      )
    );
    const res = await httpClient.get('/support/tickets', { params: cleanParams });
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
        openCount: 0,
        inProgressCount: 0,
        resolvedCount: 0,
        totalCount: 0
      }
    };
  },

  updateTicket: async (ticketId, payload) => {
    const res = await httpClient.patch(`/support/tickets/${ticketId}`, payload);
    return res?.data ?? res ?? {};
  }
};
