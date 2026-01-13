import { http } from "@/api/http";

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user?: { id: string | number; username: string; nickname?: string };
}

export async function loginApi(payload: LoginRequest): Promise<LoginResponse> {
  // ✅ 开发阶段：后端未接好时先 mock，保证主链路可跑
  if (import.meta.env.DEV) {
    return {
      token: `mock-token-${Date.now()}`,
      user: { id: payload.username, username: payload.username },
    };
  }

  // 上线/联调阶段：走真实接口
  const res = await http.post<LoginResponse>("/user/login", payload);
  return res.data;
}
