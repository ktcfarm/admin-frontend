import { httpClient } from '../../../core/http/http.factory.js';

export const intakeApi = {
  listTokens: async (params = {}) => {
    const res = await httpClient.get('/intake/tokens', { params });
    return {
      items: res?.data?.items ?? [],
      meta: res?.data?.meta ?? {
        page: params.page || 1,
        limit: params.limit || 20,
        total: 0,
        totalPages: 1
      }
    };
  },

  listGrns: async (params = {}) => {
    const res = await httpClient.get('/intake/grns', { params });
    return {
      items: res?.data?.items ?? [],
      meta: res?.data?.meta ?? {
        page: params.page || 1,
        limit: params.limit || 20,
        total: 0,
        totalPages: 1
      }
    };
  },

  issueGrn: async (tokenId, payload) => {
    const res = await httpClient.post(`/intake/tokens/${tokenId}/grn`, payload);
    return res?.data ?? res;
  }
};
