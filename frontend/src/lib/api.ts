
import axios from "axios";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

// Attach JWT to every API request
api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("access_token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }

  return config;
});

// Handle expired or invalid JWT
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (typeof window !== "undefined") {
      const status = error.response?.status;
      const url = error.config?.url || "";

      const isAuthRequest =
        url.includes("/users/login") ||
        url.includes("/users/register");

      if (status === 401 && !isAuthRequest) {
        const token = localStorage.getItem("access_token");

        if (token) {
          localStorage.removeItem("access_token");

          window.dispatchEvent(
            new Event("auth:expired")
          );
        }
      }
    }

    return Promise.reject(error);
  }
);

export default api;
