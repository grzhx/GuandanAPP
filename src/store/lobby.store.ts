// src/store/lobby.store.ts
import { defineStore } from "pinia";

export type MatchStatus = "idle" | "matching" | "matched";

export const useLobbyStore = defineStore("lobby", {
  state: () => ({
    matchCount: 4 as 1 | 2 | 3 | 4,
    createdToken: "" as string,  //  创建房间返回的 token
    status: "idle" as MatchStatus,
    progress: 0,
    total: 0,

    roomId: "" as string,
    lastJoinRoomId: "" as string,

    // ✅ 第三部分新增：WS连接状态与错误提示（可视化用）
    wsConnected: false,
    lastError: "" as string,
  }),

  actions: {
    reset() {
      this.status = "idle";
      this.progress = 0;
      this.total = 0;
      this.roomId = "";
      this.lastJoinRoomId = "";
      this.lastError = "";
    },
setCreatedToken(token: string) {
  this.createdToken = token;
},

clearCreatedToken() {
  this.createdToken = "";
},

    setMatchCount(n: 1 | 2 | 3 | 4) {
      this.matchCount = n;
    },

    setWsConnected(v: boolean) {
      this.wsConnected = v;
    },

    setLastError(msg: string) {
      this.lastError = msg;
    },

    setLastJoinRoomId(roomId: string) {
      this.lastJoinRoomId = roomId || "";
    },

    cancelMatch() {
      this.reset();
    },

    // ✅ 第三部分需要：接收 {progress,total}
    onMatchUpdate(payload: { progress: number; total: number }) {
      if (!payload.total) {
        // total=0 表示取消/清空
        this.reset();
        return;
      }
      this.status = "matching";
      this.progress = payload.progress;
      this.total = payload.total;
    },

    onGameStart(payload: { roomId: string }) {
      this.status = "matched";
      this.roomId = payload.roomId;
    },
  },
});
