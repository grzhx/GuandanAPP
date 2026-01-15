import { http } from "@/api/http";

export interface LoginRequest {
  username: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  password: string;
  confirmation: string; // ✅ 后端字段名就是 confirmation
}

interface AuthResponse {
  username?: string;
  error?: string;
}

function ensureOk(res: AuthResponse, fallbackMsg: string) {
  if (res?.error) throw new Error(res.error);
  if (!res?.username) throw new Error(fallbackMsg);
  return res.username;
}

export async function loginApi(payload: LoginRequest): Promise<{ username: string }> {
  const res = await http.post("/login", payload);
  const username = ensureOk(res.data, "登录失败");
  return { username };
}

export async function registerApi(payload: RegisterRequest): Promise<{ username: string }> {
  const res = await http.post("/register", payload);
  const username = ensureOk(res.data, "注册失败");
  return { username };
}
