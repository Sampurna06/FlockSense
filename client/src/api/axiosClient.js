import axios from "axios";

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "/api/v1",
  timeout: 12000,
  headers: {
    "Content-Type": "application/json",
  },
});

axiosClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const serverPayload = error.response?.data;
    const message =
      serverPayload?.message ||
      (error.code === "ECONNABORTED"
        ? "Request timed out. Please check if the FlockSense server is running."
        : "Unable to reach the FlockSense API server. Please try again.");

    const normalizedError = new Error(message);
    normalizedError.status = error.response?.status || 0;
    normalizedError.details = serverPayload?.details || [];
    return Promise.reject(normalizedError);
  }
);

export default axiosClient;
