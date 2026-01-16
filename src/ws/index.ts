// src/ws/index.ts
import { RealWsClient } from "@/ws/client";
import { MockWsClient } from "@/ws/mockClient";
import type { IWsClient } from "@/ws/client";
import { isWsMockEnabled } from "@/utils/mock";

// function createClient(): IWsClient {
//   const useMock = String(import.meta.env.VITE_USE_MOCK_WS ?? "true") === "true";
//   return useMock ? new MockWsClient() : new RealWsClient();
// }
function createClient(): IWsClient {
  return isWsMockEnabled() ? new MockWsClient() : new RealWsClient();
}
export const wsClient = createClient();

export function getWsUrl() {
  // 后端上线后把 VITE_WS_URL 配成 ws://localhost:8080/ws 等
  return (import.meta.env.VITE_WS_URL as string) || "ws://10.29.2.53:8080/ws";
}
