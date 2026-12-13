import { getData, request } from './http.js';

export const wasteApi = {
  summary: (months = 6) => getData(`/waste/summary?months=${months}`),
  list: async (page = 1) => {
    const response = await request(`/waste?page=${page}&limit=20`);
    return { data: response.data, pagination: response.pagination };
  },
};
