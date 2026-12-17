import axiosClient from "./axiosClient";

export const shedApi = {
  getAll: () => axiosClient.get("/sheds"),
  getById: (id) => axiosClient.get(`/sheds/${id}`),
  create: (payload) => axiosClient.post("/sheds", payload),
  update: (id, payload) => axiosClient.patch(`/sheds/${id}`, payload),
  remove: (id) => axiosClient.delete(`/sheds/${id}`),
};
