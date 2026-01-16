// src/api/auth.mock.ts
// 登录/注册的本地 Mock：用于前端脱离后端联调

import type { LoginRequest, RegisterRequest } from "@/api/auth.api";

type UserRecord = {
  password: string;
  createdAt: number;
};

const LS_KEY = "gd_mock_users";
const NET_DELAY_MS = 300; // 模拟网络延迟（可按需调）

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

function loadUsers(): Record<string, UserRecord> {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return {};
    const obj = JSON.parse(raw) as Record<string, UserRecord>;
    return obj && typeof obj === "object" ? obj : {};
  } catch {
    return {};
  }
}

function saveUsers(users: Record<string, UserRecord>) {
  localStorage.setItem(LS_KEY, JSON.stringify(users));
}

function normalizeUsername(u: string) {
  return (u ?? "").trim();
}

/**
 * Mock 登录：
 * - 如果用户不存在：为了方便前端开发，自动创建该用户（密码=本次输入）
 * - 如果用户存在：校验密码
 */
export async function loginMock(payload: LoginRequest): Promise<{ username: string }> {
  await sleep(NET_DELAY_MS);

  const username = normalizeUsername(payload.username);
  const password = payload.password ?? "";
  if (!username) throw new Error("请输入账号");
  if (!password) throw new Error("请输入密码");

  const users = loadUsers();
  const hit = users[username];

  if (!hit) {
    // ✅ 便于脱离后端开发：没有注册也能直接登录
    users[username] = { password, createdAt: Date.now() };
    saveUsers(users);
    return { username };
  }

  if (hit.password !== password) throw new Error("账号或密码错误");
  return { username };
}

/** Mock 注册：用户名存在则报错；成功后返回 { username } */
export async function registerMock(payload: RegisterRequest): Promise<{ username: string }> {
  await sleep(NET_DELAY_MS);

  const username = normalizeUsername(payload.username);
  const password = payload.password ?? "";
  const confirmation = payload.confirmation ?? "";

  if (!username) throw new Error("请输入账号");
  if (!password) throw new Error("请输入密码");
  if (password !== confirmation) throw new Error("两次密码不一致");

  const users = loadUsers();
  if (users[username]) throw new Error("账号已存在");

  users[username] = { password, createdAt: Date.now() };
  saveUsers(users);
  return { username };
}
