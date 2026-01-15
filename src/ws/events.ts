// src/ws/events.ts
//统一管理,之后与后端在这里进行映射
// ===== Client -> Server (C2S) =====
export const C2S = {
  AUTH: "auth",                 // { token }
  JOIN_MATCH: "join_match",     // { count }
  CANCEL_MATCH: "cancel_match", // {}
  JOIN_ROOM: "join_room",       // { roomId }
  PLAY_CARDS: "play_cards",     // { roomId, cards }
  PING: "ping",                 // { ts }
} as const;

// ===== Server -> Client (S2C) =====
export const S2C = {
  AUTH_OK: "auth_ok",           // { userId }
  AUTH_FAIL: "auth_fail",       // { message }
  MATCH_UPDATE: "match_update", // { progress, total }
  GAME_START: "game_start",     // { roomId, players, seatMap }
  ROOM_STATE: "room_state",     // { roomId, players, seatMap }
  PLAYED: "played",             // { roomId, playerId, cards }
  PONG: "pong",                 // { ts }
  ERROR: "error",               // { message }
} as const;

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
