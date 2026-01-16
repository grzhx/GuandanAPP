// src/ws/events.ts
//统一管理,之后与后端在这里进行映射
// ===== Client -> Server (C2S) =====
export const C2S = {
  AUTH: "auth",                 // { token }
  JOIN_MATCH: "join_match",     // { count }
  CANCEL_MATCH: "cancel_match", // {}
  JOIN_ROOM: "join_room",       // { roomId }
  PLAY_CARDS: "play_cards",     // { roomId, cards }
  PING: "ping",    
  READY_STATE: "ready_state",
  GET_DATA: "get_data",
  PASS: "pass",             // { ts }
} as const;

// ===== Server -> Client (S2C) =====
// ===== Server -> Client (S2C) =====
export const S2C = {
  PLAYED:"palyed",
  AUTH_OK: "auth_ok",
  AUTH_FAIL: "auth_fail",
  MATCH_UPDATE: "match_update",
  GAME_START: "game_start",
  ROOM_STATE: "room_state",
  ROOM_TOKEN: "room_token",   // ✅ 新增：创建房间后返回 token
  PONG: "pong",
  ERROR: "error",
  GAME_STATE: "game_state", // 后端 JSON: { game_state:true }
  GAME_UPDATE: "game_update",
  CARDS_DATA: "cards_data",   // get_cards 响应
  LAST_COMBO: "last_combo",   // get_last_combo 响应
  TURN_INFO: "turn_info",     // get_turn 响应
} as const;

// ✅ 新增：房间类型
export type RoomType = "MULTIPLE" | "SINGLE";

// ✅ 新增：创建/加入房间请求（放在 data 里发给后端）
export interface RoomJoinCreateRequest {
  roomId: string;        // "" 创建；"ABC123" 加入
  type: RoomType;        // MULTIPLE / SINGLE
  username: string;
  level?: number;        // SINGLE 才需要
}

// ✅ 新增：创建响应
export interface RoomTokenPayload {
  token: string;
}

// ✅ 新增：后端广播的房间信息结构（按你给的接口）
export interface RoomInfoBroadcast {
  roomId: string;
  hostId: number;
  players: Array<{
    seat: number;   // 0-3
    uid: number;    // 0 表示空位
    ready: boolean;
    online: boolean;
  }>;
}


export type C2SEvent = typeof C2S[keyof typeof C2S];
export type S2CEvent = typeof S2C[keyof typeof S2C];

// ===== Payload Types (可随增量扩展) =====
export type MatchCount = 1 | 2 | 3 | 4;

export interface PlayerBrief {
  id: string;
  name: string;
}

export type Seat = "bottom" | "left" | "top" | "right";

export type SeatMap = Record<Seat, string>; // seat -> playerId

export interface GameStartPayload {
  roomId: string;
  players: PlayerBrief[];
  seatMap: SeatMap;
}

export interface MatchUpdatePayload {
  progress: number;
  total: number;
}

export interface PlayCardsPayload {
  roomId: string;
  cards: Array<{ id: string; suit: string; rank: string }>;
}

export interface PlayedPayload {
  roomId: string;
  playerId: string;
  cards: Array<{ id: string; suit: string; rank: string }>;
}
