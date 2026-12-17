import axiosClient from "./axiosClient";

export const expenseApi = {
  getAll: (params = {}) => axiosClient.get("/expenses", { params }),
  create: (payload) => axiosClient.post("/expenses", payload),
  update: (id, payload) => axiosClient.patch(`/expenses/${id}`, payload),
  remove: (id) => axiosClient.delete(`/expenses/${id}`),
};
