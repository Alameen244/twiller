import axios from "axios";
import { auth } from "../Context/firebase";

export const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_BACKEND_URL,
});

axiosInstance.interceptors.request.use(async (config) => {
  // Let the browser set multipart/form-data boundary for FormData
  if (config.data instanceof FormData) {
    if (config.headers?.delete) {
      config.headers.delete("Content-Type");
    } else if (config.headers) {
      delete config.headers["Content-Type"];
    }
  } else if (config.headers && !config.headers["Content-Type"]) {
    config.headers["Content-Type"] = "application/json";
  }

  // Wait for local Firebase auth hydration so SWR startup requests include a token
  if (auth && !auth.currentUser && typeof auth.authStateReady === "function") {
    await auth.authStateReady();
  }

  if (auth?.currentUser && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${await auth.currentUser.getIdToken()}`;
  }
  return config;
});

export default axiosInstance;
