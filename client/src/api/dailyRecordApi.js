import axiosClient from "./axiosClient";

export const dailyRecordApi = {
  getAll: (params = {}) => axiosClient.get("/daily-records", { params }),
  create: (payload) => axiosClient.post("/daily-records", payload),
  update: (id, payload) => axiosClient.patch(`/daily-records/${id}`, payload),
  remove: (id) => axiosClient.delete(`/daily-records/${id}`),
};
