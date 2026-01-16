// src/ws/mockClient.ts
import type { IWsClient } from "@/ws/client";
import {
  C2S,
  S2C,
  type MatchCount,
  type GameStartPayload,
  type PlayerBrief,
  type SeatMap,
} from "@/ws/events";

type RoomSlot = { seat: number; uid: number; ready: boolean; online: boolean };
type Room = {
  roomId: string;
  hostId: number;
  nextUid: number;
  slots: RoomSlot[];
  started: boolean;
};

export class MockWsClient implements IWsClient {
  private connected = false;
  private handlers = new Map<string, Set<(data?: any) => void>>();

  // roomId -> room
  private rooms = new Map<string, Room>();

  // 让“同一用户名重复 join_room”变成幂等（避免匹配进入后 GameBoard 再 join 导致“满房”报错）
  // key: `${roomId}|${username}` -> uid
  private memberByName = new Map<string, number>();

  // play_cards 没带 roomId 时的兜底
  private lastRoomId = "";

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

    // ===== AUTH =====
    if (event === C2S.AUTH) {
      setTimeout(() => this.emit(S2C.AUTH_OK, { userId: "mock-user" }), 80);
      return;
    }

    // ===== MATCH =====
    if (event === C2S.JOIN_MATCH) {
      const total = (data?.count ?? 4) as MatchCount;
      this.mockMatch(total);
      return;
    }

    if (event === C2S.CANCEL_MATCH) {
      this.emit(S2C.MATCH_UPDATE, { progress: 0, total: 0 });
      return;
    }

    // ===== ROOM =====
    if (event === C2S.JOIN_ROOM) {
      const req = data || {};
      const username = String(req.username ?? "你").trim() || "你";

      // 创建房间：roomId 为空/未传
      if (!req.roomId) {
        const token = this.newToken();
        const room = this.createRoom(token);

        this.lastRoomId = token;
        this.memberByName.set(`${token}|${username}`, room.hostId);

        setTimeout(() => this.emit(S2C.ROOM_TOKEN, { token }), 60);
        setTimeout(() => this.emit(S2C.ROOM_STATE, this.toRoomState(room)), 120);
        return;
      }

      // 加入房间：roomId 有值
      const token = String(req.roomId);
      const room = this.rooms.get(token);
      if (!room) {
        this.emit(S2C.ERROR, { code: 3001, msg: "Room not found" });
        return;
      }

      this.lastRoomId = token;

      // 幂等 join：同名用户再次 join 不占新座位
      const existedUid = this.memberByName.get(`${token}|${username}`);
      if (existedUid) {
        setTimeout(() => this.emit(S2C.ROOM_STATE, this.toRoomState(room)), 80);
        // 如果房间已开始，补发一次 GAME_START，确保页面刷新后也能进入“开始态”
        if (room.started) {
          setTimeout(() => this.emit(S2C.GAME_START, this.buildGameStartForRoom(room)), 120);
        }
        return;
      }

      // 找空位加入
      const empty = room.slots.find((s) => s.uid === 0);
      if (!empty) {
        // ✅ 不再报错：直接同步房间状态（避免匹配进入后页面再 join 导致“房间已满”）
        setTimeout(() => this.emit(S2C.ROOM_STATE, this.toRoomState(room)), 80);
        if (!room.started) {
          // 满人但未开始：补一次开始
          room.started = true;
          setTimeout(() => this.emit(S2C.GAME_START, this.buildGameStartForRoom(room)), 120);
        }
        return;
      }

      const uid = room.nextUid++;
      empty.uid = uid;
      empty.ready = true;
      empty.online = true;

      this.memberByName.set(`${token}|${username}`, uid);

      setTimeout(() => this.emit(S2C.ROOM_STATE, this.toRoomState(room)), 120);

      // 满 4 人则开始
      const full = room.slots.every((s) => s.uid !== 0);
      if (full && !room.started) {
        room.started = true;
        setTimeout(() => this.emit(S2C.GAME_START, this.buildGameStartForRoom(room)), 240);
      }
      return;
    }

    // ===== PLAY =====
    if (event === C2S.PLAY_CARDS) {
      // 这里只做“桌面展示”的广播；手牌扣减由前端自己维护
      const roomId = String(data?.roomId || this.lastRoomId || "mock-room");
      const cards = Array.isArray(data?.cards) ? data.cards : [];
      setTimeout(() => {
        this.emit(S2C.PLAYED, { roomId, playerId: "p1", cards });
      }, 60);
      return;
    }

    // ===== HEARTBEAT =====
    if (event === C2S.PING) {
      this.emit(S2C.PONG, { ts: Date.now() });
      return;
    }

    // 其他事件：当前 mock 不处理，直接忽略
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

  /**
   * Mock 匹配：完成后直接生成“满 4 人房间”，并依次发
   * MATCH_UPDATE -> ROOM_STATE -> GAME_START
   * 这样 Lobby 能跳转 /game/:roomId，GameBoard 也能直接开始做“理牌/出牌”等动作
   */
  private mockMatch(total: MatchCount) {
    // 先给一个“匹配中”过渡
    this.emit(S2C.MATCH_UPDATE, { progress: 1, total });

    // 直接生成一个满房
    const roomId = `M${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    const room = this.createFullRoom(roomId);
    this.lastRoomId = roomId;

    setTimeout(() => {
      this.emit(S2C.MATCH_UPDATE, { progress: total, total });

      // 先同步房间（用于座位显示）
      this.emit(S2C.ROOM_STATE, this.toRoomState(room));

      // 再开始游戏（用于进入“开始态”）
      room.started = true;
      this.emit(S2C.GAME_START, this.buildGameStartForRoom(room));
    }, 180);
  }

  private newToken() {
    return Math.random().toString(36).slice(2, 8).toUpperCase();
  }

  private createRoom(roomId: string): Room {
    const hostId = 101;
    const room: Room = {
      roomId,
      hostId,
      nextUid: hostId + 1,
      started: false,
      slots: [
        { seat: 0, uid: hostId, ready: true, online: true },
        { seat: 1, uid: 0, ready: false, online: false },
        { seat: 2, uid: 0, ready: false, online: false },
        { seat: 3, uid: 0, ready: false, online: false },
      ],
    };
    this.rooms.set(roomId, room);
    return room;
  }

  private createFullRoom(roomId: string): Room {
    const hostId = 101;
    const room: Room = {
      roomId,
      hostId,
      nextUid: hostId + 4,
      started: true,
      slots: [
        { seat: 0, uid: hostId, ready: true, online: true },
        { seat: 1, uid: hostId + 1, ready: true, online: true },
        { seat: 2, uid: hostId + 2, ready: true, online: true },
        { seat: 3, uid: hostId + 3, ready: true, online: true },
      ],
    };
    this.rooms.set(roomId, room);
    return room;
  }

  private toRoomState(room: Room) {
    return { roomId: room.roomId, hostId: room.hostId, players: room.slots };
  }

  private seatIndexToKey(i: number): keyof SeatMap | null {
    if (i === 0) return "bottom";
    if (i === 1) return "left";
    if (i === 2) return "top";
    if (i === 3) return "right";
    return null;
  }

  private buildGameStartForRoom(room: Room): GameStartPayload {
    const seatMap: SeatMap = { bottom: "", left: "", top: "", right: "" };
    const players: PlayerBrief[] = [];

    for (const s of room.slots) {
      if (!s.uid) continue;
      const key = this.seatIndexToKey(s.seat);
      if (!key) continue;

      const id = String(s.uid);
      seatMap[key] = id;

      // 名字只用于展示：不影响你现有“出牌/理牌”等动作逻辑
      const name = s.seat === 0 ? "你" : `玩家${s.seat + 1}`;
      players.push({ id, name });
    }

    return { roomId: room.roomId, players, seatMap };
  }
}
