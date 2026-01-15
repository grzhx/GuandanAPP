// src/ws/mockClient.ts
import type { IWsClient } from "@/ws/client";
import { C2S, S2C, type MatchCount, type GameStartPayload, type PlayerBrief, type SeatMap } from "@/ws/events";

export class MockWsClient implements IWsClient {
  private connected = false;
  private handlers = new Map<string, Set<(data?: any) => void>>();

  connect(_url: string) {
    this.connected = true;
    setTimeout(() => this.emit("open"), 50);
  }

  disconnect() {
    this.connected = false;
    this.emit("close");
  }

  isConnected() {
    return this.connected;
  }

  send(event: any, data?: any) {
    if (!this.connected) return;

    if (event === C2S.AUTH) {
      // token 校验模拟
      setTimeout(() => this.emit(S2C.AUTH_OK, { userId: "mock-user" }), 80);
      return;
    }

    if (event === C2S.JOIN_MATCH) {
      const total = (data?.count ?? 4) as MatchCount;
      this.mockMatch(total);
      return;
    }

    if (event === C2S.CANCEL_MATCH) {
      // 简化：不做复杂队列，直接告知归零
      this.emit(S2C.MATCH_UPDATE, { progress: 0, total: 0 });
      return;
    }

    if (event === C2S.JOIN_ROOM) {
  const req = data || {};
  const isCreate = !req.roomId;

  if (isCreate) {
    const token = Math.random().toString(36).slice(2, 8).toUpperCase();
    const hostId = 101;

    const room = {
      hostId,
      nextUid: hostId + 1,
      slots: [
        { seat: 0, uid: hostId, ready: true, online: true },
        { seat: 1, uid: 0, ready: false, online: false },
        { seat: 2, uid: 0, ready: false, online: false },
        { seat: 3, uid: 0, ready: false, online: false },
      ],
    };

    this.rooms.set(token, room);

    setTimeout(() => this.emit(S2C.ROOM_TOKEN, { token }), 60);
    setTimeout(() => this.emit(S2C.ROOM_STATE, { roomId: token, hostId: room.hostId, players: room.slots }), 120);
    return;
  }

  const token = String(req.roomId);
  const room = this.rooms.get(token);
  if (!room) {
    this.emit(S2C.ERROR, { code: 3001, msg: "Room not found" });
    return;
  }

  const empty = room.slots.find((s) => s.uid === 0);
  if (!empty) {
    this.emit(S2C.ERROR, { code: 3001, msg: "Room is full" });
    return;
  }

  const uid = room.nextUid++;
  empty.uid = uid;
  empty.ready = true;
  empty.online = true;

  // 广播房间信息
  setTimeout(() => this.emit(S2C.ROOM_STATE, { roomId: token, hostId: room.hostId, players: room.slots }), 120);

  // 满 4 人，模拟开始
  const full = room.slots.every((s) => s.uid !== 0);
  if (full) {
    const start = this.buildGameStart(); // 你原来的方法
    setTimeout(() => this.emit(S2C.GAME_START, { ...start, roomId: token }), 300);
  }
  return;
}


    if (event === C2S.PLAY_CARDS) {
      // 简单广播：前端自己维护手牌扣减，这里只负责“桌面显示”
      const roomId = data?.roomId ?? "mock-room";
      const cards = Array.isArray(data?.cards) ? data.cards : [];
      setTimeout(() => {
        this.emit(S2C.PLAYED, { roomId, playerId: "p1", cards });
      }, 80);
      return;
    }

    if (event === C2S.PING) {
      this.emit(S2C.PONG, { ts: Date.now() });
      return;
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

  private mockMatch(total: MatchCount) {
    let progress = 1;
    this.emit(S2C.MATCH_UPDATE, { progress, total });

    const timer = window.setInterval(() => {
      progress++;
      this.emit(S2C.MATCH_UPDATE, { progress: Math.min(progress, total), total });

      if (progress >= total) {
        window.clearInterval(timer);
        const start = this.buildGameStart();
        this.emit(S2C.GAME_START, start);
      }
    }, 700);
  }
private rooms = new Map<
  string,
  { hostId: number; nextUid: number; slots: Array<{ seat: number; uid: number; ready: boolean; online: boolean }> }
>();

  private buildGameStart(): GameStartPayload {
    const roomId = `mock-${Date.now()}`;

    const players: PlayerBrief[] = [
      { id: "p1", name: "你" },
      { id: "p2", name: "玩家2" },
      { id: "p3", name: "玩家3" },
      { id: "p4", name: "玩家4" },
    ];

    const seatMap: SeatMap = {
      bottom: "p1",
      left: "p2",
      top: "p3",
      right: "p4",
    };

    return { roomId, players, seatMap };
  }

  private buildRoomState(roomId: string) {
    // 与 GAME_START 保持一致：后期后端可在 join_room 返回完整状态
    const start = this.buildGameStart();
    return { roomId, players: start.players, seatMap: start.seatMap };
  }
}
