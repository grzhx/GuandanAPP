// src/api/auth.api.ts
import axios from "axios";
// Mock 全部停用
const rawBase = import.meta.env.VITE_API_BASE_URL as string | undefined;
const API_BASE_URL = (rawBase || "").replace(/\/+$/, ""); // 去掉末尾 /

if (!API_BASE_URL) {
  throw new Error(
    "VITE_API_BASE_URL 未配置：请在 .env.development 中设置为 http://10.29.2.53:8080"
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
  const res = await axios.post(`${API_BASE_URL}/login`, payload, {
    headers: { "Content-Type": "application/json" },
    timeout: 15000,
  });

  const data = res.data ?? {};
  const code = data.code ?? data.status ?? res.status;
  if (code && code !== 200 && code !== 0 && code !== "OK") {
    throw new Error(data.message || data.msg || "登录失败，请检查账号或密码");
  }
  if (!data.username) {
    throw new Error(data.message || data.msg || "账号或密码错误");
  }

  return { username: data.username };
}

export async function registerApi(payload: RegisterRequest): Promise<{ username: string }> {
  const res = await axios.post(`${API_BASE_URL}/register`, payload, {
    headers: { "Content-Type": "application/json" },
    timeout: 15000,
  });

  const data = res.data ?? {};
  const code = data.code ?? data.status ?? res.status;
  if (code && code !== 200 && code !== 0 && code !== "OK") {
    throw new Error(data.message || data.msg || "注册失败，账号可能已存在");
  }
  if (!data.username) {
    throw new Error(data.message || data.msg || "注册失败，账号可能已存在");
  }

  return { username: data.username };
}
