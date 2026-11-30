import { httpClient } from '../../../core/http/http.factory.js';

export const farmersApi = {
  listFarmers: async (params = {}) => {
    const res = await httpClient.get('/farmers', { params });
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

  getFarmerById: async (farmerId) => {
    const res = await httpClient.get(`/farmers/${farmerId}`);
    return res?.data ?? res;
  },

  updateKycStatus: async (farmerId, payload) => {
    const res = await httpClient.patch(`/farmers/${farmerId}/kyc`, payload);
    return res?.data ?? res;
  }
};
