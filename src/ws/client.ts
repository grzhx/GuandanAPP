// src/ws/client.ts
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
          const msg = JSON.parse(evt.data) as WsMessage;
          if (!msg?.event) return;
          this.emit(msg.event, msg.data);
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
    const msg: WsMessage = { event, data };
    this.ws.send(JSON.stringify(msg));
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
    // 预留：后端可用 ping/pong 或心跳包维持连接
    this.stopHeartbeat();
    this.heartbeatTimer = window.setInterval(() => {
      if (this.isConnected()) {
        this.ws!.send(JSON.stringify({ event: "ping", data: { ts: Date.now() } }));
      }
    }, 15000);
  }

  private stopHeartbeat() {
    if (this.heartbeatTimer) window.clearInterval(this.heartbeatTimer);
    this.heartbeatTimer = null;
  }
}
