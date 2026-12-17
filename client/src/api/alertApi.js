import axiosClient from "./axiosClient";

export const alertApi = {
  getAll: (params = {}) => axiosClient.get("/alerts", { params }),
  updateStatus: (id, status) =>
    axiosClient.patch(`/alerts/${id}/status`, { status }),
  getConfig: () => axiosClient.get("/alerts/config"),
  updateConfig: (rules) => axiosClient.put("/alerts/config", { rules }),
  resetConfig: () => axiosClient.post("/alerts/config/reset"),
  evaluateNow: () => axiosClient.post("/alerts/evaluate"),
};
