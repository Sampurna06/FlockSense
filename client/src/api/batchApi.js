import axiosClient from "./axiosClient";

export const batchApi = {
  getAll: (params = {}) => axiosClient.get("/batches", { params }),
  getById: (id) => axiosClient.get(`/batches/${id}`),
  create: (payload) => axiosClient.post("/batches", payload),
  update: (id, payload) => axiosClient.patch(`/batches/${id}`, payload),
  remove: (id) => axiosClient.delete(`/batches/${id}`),
};
