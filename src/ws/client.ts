// src/ws/client.ts
import { C2S, S2C } from "@/ws/events";
import type { C2SEvent, S2CEvent } from "@/ws/events";
export type WsMessage = {
  event: string;
  data?: any;
};

// 统一接口：真实 WS / Mock WS 都实现它
export interface IWsClient {
  connect(url: string): void;
  disconnect(): void;
  isConnected(): boolean;
  send(event: C2SEvent, data?: any): void;
  on(event: S2CEvent | "open" | "close" | "error", handler: (data?: any) => void): void;
  off(event: S2CEvent | "open" | "close" | "error", handler: (data?: any) => void): void;
}

export class RealWsClient implements IWsClient {
  private ws: WebSocket | null = null;
  private handlers = new Map<string, Set<(data?: any) => void>>();
  private url = "";
  private reconnectTimer: number | null = null;
  private heartbeatTimer: number | null = null;
  private manualClose = false;

  connect(url: string) {
    this.url = url;
    this.manualClose = false;
    this.open();
  }

  private open() {
    if (!this.url) return;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    try {
      this.ws = new WebSocket(this.url);

      this.ws.onopen = () => {
        this.emit("open");
        this.startHeartbeat();
        this.clearReconnect();
      };

      this.ws.onclose = () => {
        this.emit("close");
        this.stopHeartbeat();
        if (!this.manualClose) this.scheduleReconnect();
      };

      this.ws.onerror = () => {
        this.emit("error");
      };

      this.ws.onmessage = (evt) => {
  try {
    const raw = JSON.parse(evt.data);
    console.log('[WS 收到]', raw);

    // 1) pong
    if (raw?.type === "pong") {
      this.emit(S2C.PONG, raw);
      return;
    }

    // 2) 创建房间返回 token：{ token: "ABC123" }
    if (typeof raw?.token === "string") {
      this.emit(S2C.ROOM_TOKEN, raw); // 你 events.ts 里需要有 ROOM_TOKEN
      return;
    }

    // 3) 加入/状态变更广播房间信息：{ roomId, hostId, players:[...] }
    if (raw?.roomId && Array.isArray(raw?.players)) {
      this.emit(S2C.ROOM_STATE, raw);
      return;
    }

    // 4) 游戏开始：{ game_state: true }
    if (raw?.game_state === true) {
      this.emit(S2C.GAME_STATE, raw); // 你 events.ts 里需要有 GAME_STATE
      return;
    }

    // 4.5) 游戏进度更新：{ type:"game_update", ... }
    if (raw?.type === "game_update") {
      this.emit(S2C.GAME_UPDATE, raw);
      return;
    }

    // 4.6) get_cards / get_last_combo / get_turn 响应（username 可选）
    if (Array.isArray(raw?.cards)) {
      this.emit(S2C.CARDS_DATA, raw);
      return;
    }
    if (raw && Object.prototype.hasOwnProperty.call(raw, "pattern") && Array.isArray(raw.cards)) {
      this.emit(S2C.LAST_COMBO, raw);
      return;
    }
    if (typeof raw?.seat === "number") {
      this.emit(S2C.TURN_INFO, raw);
      return;
    }

    // 5) 错误：{ code, msg } 或 { error: "..." }
    if (raw?.code || raw?.msg || raw?.error) {
      this.emit(S2C.ERROR, raw);
      return;
    }
  } catch {
    // ignore
  }
};

    } catch {
      this.scheduleReconnect();
    }
  }

  disconnect() {
    this.manualClose = true;
    this.clearReconnect();
    this.stopHeartbeat();
    this.ws?.close();
    this.ws = null;
  }

  isConnected() {
    return !!this.ws && this.ws.readyState === WebSocket.OPEN;
  }

 send(event: C2SEvent, data?: any) {
  if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;

  let payload: any = null;

  switch (event) {
    case C2S.PING:
      // 后端心跳：{ type:"ping" }
      payload = { type: "ping" };
      break;

    case C2S.JOIN_ROOM:
      // 后端建房/加房：直接发 { roomId, type, username, level? }
      payload = data;
      break;

    case C2S.READY_STATE:
      // 后端准备：{ state: true/false }
      payload = { state: !!data?.state };
      break;

    case C2S.PLAY_CARDS:
      // 后端出牌：{ action:"play_cards", cards:[{color,number}], roomId? }
      payload = { action: "play_cards", cards: data?.cards ?? [] };
      if (data?.roomId) payload.roomId = data.roomId;
      break;

    case C2S.PASS:
      payload = { action: "pass" };
      if (data?.roomId) payload.roomId = data.roomId;
      break;

    case C2S.GET_DATA:
      // 兼容 get_cards / get_last_combo / get_turn
      payload = data?.action ? data : { action: "get_data", username: data?.username };
      break;

    default:
      // 你现有的 JOIN_MATCH/CANCEL_MATCH/AUTH 后端还不支持，发了也不会处理
      payload = data; // 或直接 return;
      break;
  }

  if (payload) {
    console.log('[WS 发送]', payload);
    this.ws.send(JSON.stringify(payload));
  }
}

  on(event: any, handler: (data?: any) => void) {
    if (!this.handlers.has(event)) this.handlers.set(event, new Set());
    this.handlers.get(event)!.add(handler);
  }

  off(event: any, handler: (data?: any) => void) {
    this.handlers.get(event)?.delete(handler);
  }

  private emit(event: string, data?: any) {
    this.handlers.get(event)?.forEach((h) => h(data));
  }

  private scheduleReconnect() {
    if (this.reconnectTimer) return;
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      this.open();
    }, 1000);
  }

  private clearReconnect() {
    if (this.reconnectTimer) window.clearTimeout(this.reconnectTimer);
    this.reconnectTimer = null;
  }

  private startHeartbeat() {
  this.stopHeartbeat();
  this.heartbeatTimer = window.setInterval(() => {
    if (this.isConnected()) {
      this.ws!.send(JSON.stringify({ type: "ping" }));
    }
  }, 30000); // 后端文档写 30s
}


  private stopHeartbeat() {
    if (this.heartbeatTimer) window.clearInterval(this.heartbeatTimer);
    this.heartbeatTimer = null;
  }
}
