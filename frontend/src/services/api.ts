import axios from "axios";
import { useAuthStore } from "../store/authStore";

const API_URL = import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? "/api" : "http://localhost:4000/api");

export const api = axios.create({ baseURL: API_URL });

api.interceptors.request.use(config => {
  const token = useAuthStore.getState().accessToken;
  if (token && config.headers) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let refreshing: Promise<string | null> | null = null;

api.interceptors.response.use(
  res => res,
  async err => {
    const original = err.config;
    // A temporary password has to be replaced before anything else works.
    if (err.response?.status === 403 && err.response.data?.field === "mustChangePassword") {
      useAuthStore.setState(s => ({ staff: s.staff && { ...s.staff, mustChangePassword: true } }));
    }
    // A 401 from these means bad credentials, not an expired session.
    if (err.response?.status === 401 && !original._retried && !/^\/auth\/(login|refresh)/.test(original.url ?? "")) {
      original._retried = true;
      refreshing ??= useAuthStore.getState().refreshAccessToken();
      const token = await refreshing;
      refreshing = null;
      if (token) {
        original.headers.Authorization = `Bearer ${token}`;
        return api(original);
      }
      useAuthStore.getState().logout();
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

// Every service module unwraps { success, data } / throws the API's message
// on failure, so components only ever deal with plain data or a thrown Error.
export async function unwrap<T>(promise: Promise<{ data: { success: boolean; data?: T; message?: string } }>): Promise<T> {
  const { data: body } = await promise.catch(err => {
    if (!axios.isAxiosError(err)) throw err;
    if (!err.response) throw new Error("Can’t reach the server. Check the connection and try again.");
    if (err.response.status === 429) throw new Error("Too many attempts. Wait a few minutes, then try again.");
    throw new Error(err.response.data?.message ?? "Something went wrong on the server. Try again.");
  });
  if (!body.success) throw new Error(body.message ?? "Request failed");
  return body.data as T;
}
