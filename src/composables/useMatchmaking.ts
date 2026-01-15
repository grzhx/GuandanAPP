// src/composables/useMatchmaking.ts
import { wsClient, getWsUrl } from "@/ws";
import { C2S } from "@/ws/events";
import type { Card } from "@/store/game.store";
import { useLobbyStore } from "@/store/lobby.store";
import { getToken } from "@/utils/storage";

export function useMatchmaking() {
  const lobbyStore = useLobbyStore();

  function ensureConnected() {
    if (!wsClient.isConnected()) {
      wsClient.connect(getWsUrl());
    }

    // 预留：后端可在 WS 连接后需要 AUTH
    const token = getToken();
    if (token) wsClient.send(C2S.AUTH, { token });
  }

  function startMatch(count: 1 | 2 | 3 | 4) {
    lobbyStore.setLastError("");
    ensureConnected();
    wsClient.send(C2S.JOIN_MATCH, { count });
  }

  function cancelMatch() {
    wsClient.send(C2S.CANCEL_MATCH, {});
    lobbyStore.cancelMatch();
  }

  function joinRoom(roomId: string) {
    ensureConnected();
    wsClient.send(C2S.JOIN_ROOM, { roomId });
  }

  function playCards(roomId: string, cards: Card[]) {
    ensureConnected();
    wsClient.send(C2S.PLAY_CARDS, {
      roomId,
      cards: cards.map((c) => ({ id: c.id, suit: c.suit, rank: c.rank })),
    });
  }

  return { startMatch, cancelMatch, joinRoom, playCards, ensureConnected };
}
