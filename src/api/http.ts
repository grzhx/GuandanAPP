// src/api/http.ts
// src/api/http.ts
import axios, { AxiosError } from "axios";
import { getToken, clearToken } from "@/utils/storage";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

// ✅ 没配就直接报错，避免悄悄走 /api
if (!API_BASE_URL) {
  throw new Error("VITE_API_BASE_URL 未配置，请在 .env.development 设置为 http://10.29.2.53:端口");
}

export const http = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});


let onUnauthorized: (() => void) | null = null;

export function setupHttpInterceptors(opts?: { onUnauthorized?: () => void }) {
  onUnauthorized = opts?.onUnauthorized ?? null;
}

// 请求拦截：注入 token
http.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 响应拦截：统一处理错误
http.interceptors.response.use(
  (res) => res,
  (err: AxiosError<any>) => {
    const status = err.response?.status;

    // 401：token 失效/未登录
    if (status === 401) {
      clearToken();

      // 让调用方决定怎么做：弹提示 / store 登出 / router 跳转
      if (onUnauthorized) onUnauthorized();
      else window.location.href = "/login";
    }

    return Promise.reject(err);
  }
);
