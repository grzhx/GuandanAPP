// src/api/auth.api.ts
import axios from "axios";
import { isAuthMockEnabled } from "@/utils/mock";
import { loginMock, registerMock } from "@/api/auth.mock";
const USE_MOCK = isAuthMockEnabled();
const rawBase = import.meta.env.VITE_API_BASE_URL as string | undefined;
const API_BASE_URL = (rawBase || "").replace(/\/+$/, ""); // 去掉末尾 /

// if (!API_BASE_URL) {
//   throw new Error("VITE_API_BASE_URL 未配置：请在 .env.development 中设置为 http://10.29.2.53:8080");
// }
// ✅ Mock 开启时允许不配置后端地址
if (!API_BASE_URL && !USE_MOCK) {
  throw new Error(
    "VITE_API_BASE_URL 未配置：请在 .env.development 中设置为 http://10.29.2.53:8080（或开启 VITE_AUTH_MOCK=true）"
  );
}
export interface LoginRequest {
  username: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  password: string;
  confirmation: string; // ✅ 后端字段名就是 confirmation
}

export async function loginApi(payload: LoginRequest): Promise<{ username: string }> {
  if (USE_MOCK) return loginMock(payload);
  const res = await axios.post(`${API_BASE_URL}/login`, payload, {
    headers: { "Content-Type": "application/json" },
    timeout: 15000,
  });

  // 后端返回 { username }；若没有就用 payload.username 兜底
  return { username: res.data?.username ?? payload.username };
}

export async function registerApi(payload: RegisterRequest): Promise<{ username: string }> {
   if (USE_MOCK) return registerMock(payload);
  const res = await axios.post(`${API_BASE_URL}/register`, payload, {
    headers: { "Content-Type": "application/json" },
    timeout: 15000,
  });

  return { username: res.data?.username ?? payload.username };
}
