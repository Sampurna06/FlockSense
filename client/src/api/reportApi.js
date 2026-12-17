import axiosClient from "./axiosClient";

export const reportApi = {
  getBatchReport: (params = {}) =>
    axiosClient.get("/reports/batches", { params }),
  getExportUrl: (params = {}) => {
    const base = import.meta.env.VITE_API_BASE_URL || "/api/v1";
    const qs = new URLSearchParams();
    if (params.shedId) qs.set("shedId", params.shedId);
    if (params.status) qs.set("status", params.status);
    const query = qs.toString();
    return `${base}/reports/batches/export${query ? `?${query}` : ""}`;
  },
};
