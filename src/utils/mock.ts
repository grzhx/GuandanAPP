// src/utils/mock.ts
// 统一管理 Mock 开关，避免在各处散落 import.meta.env 判断

/**
 * 登录/注册接口是否启用 Mock：
 * - 在 .env.development 里设置：VITE_AUTH_MOCK=true
 * - 支持 true/1/yes/on（大小写不敏感）
 */
export function isAuthMockEnabled(): boolean {
  const raw = (import.meta.env.VITE_AUTH_MOCK ?? "").toString().trim().toLowerCase();
  return raw === "true" || raw === "1" || raw === "yes" || raw === "on";
}
/**
 * 匹配/游戏流程 Mock 开关（用于脱离后端直接进房间）
 * - 单独开关：VITE_MATCH_MOCK=true
 * - 默认跟随登录 Mock：当 VITE_AUTH_MOCK=true 时，这里也会开启
 */
export function isMatchMockEnabled(): boolean {
  const raw = (import.meta.env.VITE_MATCH_MOCK ?? "").toString().trim().toLowerCase();
  const self = raw === "true" || raw === "1" || raw === "yes" || raw === "on";
  return self || isAuthMockEnabled();
}

/** WS 是否使用 Mock（与 ws/index.ts 的选择保持一致） */
export function isWsMockEnabled(): boolean {
  const raw = (import.meta.env.VITE_USE_MOCK_WS ?? "true").toString().trim().toLowerCase();
  const env = raw === "true" || raw === "1" || raw === "yes" || raw === "on";
  return isMatchMockEnabled() || env;
}
