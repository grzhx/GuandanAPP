// src/composables/useMatchmaking.ts
import { wsClient, getWsUrl } from "@/ws";
import { C2S } from "@/ws/events";
import type { Card } from "@/store/game.store";
import { useLobbyStore } from "@/store/lobby.store";
import { getToken } from "@/utils/storage";
import { useUserStore } from "@/store/user.store";
import type { RoomType } from "@/ws/events";
export function useMatchmaking() {
  const lobbyStore = useLobbyStore();

  function ensureConnected() {
    if (!wsClient.isConnected()) {
      wsClient.connect(getWsUrl());
    }

    // 预留：后端可在 WS 连接后需要 AUTH
    // const token = getToken();
    // if (token) wsClient.send(C2S.AUTH, { token });
  }

  function startMatch(count: 1 | 2 | 3 | 4, opts?: { type?: RoomType }) {
    lobbyStore.setLastError("");
    ensureConnected();
    const payload: any = { count };
    if (opts?.type) payload.type = opts.type;
    wsClient.send(C2S.JOIN_MATCH, payload);
  }

  function cancelMatch() {
    wsClient.send(C2S.CANCEL_MATCH, {});
    lobbyStore.cancelMatch();
  }
const userStore = useUserStore();
function joinRoom(roomId: string, opts?: { type?: RoomType; username?: string; level?: number }) {
  ensureConnected();
  const type = opts?.type ?? ("MULTIPLE" as RoomType);
  const username = opts?.username ?? userStore.displayName;
  const payload: any = { roomId, type, username, token: getToken() };
  if (type === "SINGLE") payload.level = opts?.level ?? 2;
  wsClient.send(C2S.JOIN_ROOM, payload);
}

function toBackendCard(c: Card) {
  const colorMap: Record<string, string> = {
    S: "Spade",
    H: "Heart",
    D: "Diamond",
    C: "Club",
    J: "Joker",
  };

  const numberMap: Record<string, number> = {
    A: 1, K: 13, Q: 12, J: 11,
    "10": 10, "9": 9, "8": 8, "7": 7, "6": 6, "5": 5, "4": 4, "3": 3,
    "2": 14,
    BJ: 15,
    RJ: 16,
  };

  return { color: colorMap[c.suit], number: numberMap[c.rank] };
}

// ✅ 兼容两种调用：playCards(cards) / playCards(roomId, cards)
function playCards(cards: Card[]): void;
function playCards(roomId: string, cards: Card[]): void;
function playCards(a: any, b?: any) {
  ensureConnected();
  const roomId = typeof a === "string" ? a : lobbyStore.roomId;
  const cards: Card[] = Array.isArray(a) ? a : (Array.isArray(b) ? b : []);
  wsClient.send(C2S.PLAY_CARDS, { roomId, cards: cards.map(toBackendCard) });
  // 出牌后请求最新手牌/出牌状态（后端确定顺序）
  const rid = roomId || lobbyStore.roomId;
  const username = userStore.user.username || userStore.token;
  if (rid) {
    if (username) wsClient.send(C2S.GET_DATA, { action: "get_cards", username, roomId: rid });
    wsClient.send(C2S.GET_DATA, { action: "get_last_combo", roomId: rid });
    wsClient.send(C2S.GET_DATA, { action: "get_turn", roomId: rid });
  }
}

  function getCards(username: string, roomId?: string) {
    ensureConnected();
    wsClient.send(C2S.GET_DATA, { action: "get_cards", username, roomId });
  }

  function getLastCombo(roomId?: string) {
    ensureConnected();
    wsClient.send(C2S.GET_DATA, { action: "get_last_combo", roomId });
  }

  function getTurn(roomId?: string) {
    ensureConnected();
    wsClient.send(C2S.GET_DATA, { action: "get_turn", roomId });
  }

  function getHistory(roomId?: string) {
    ensureConnected();
    wsClient.send(C2S.GET_DATA, { action: "get_history", roomId });
  }

  return { startMatch, cancelMatch, joinRoom, playCards, getCards, getLastCombo, getTurn, getHistory, ensureConnected };
}
