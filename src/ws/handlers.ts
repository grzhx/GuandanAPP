// src/ws/handlers.ts
import type { IWsClient } from "@/ws/client";
import { S2C, type GameStartPayload, type MatchUpdatePayload, type PlayedPayload } from "@/ws/events";
import { useLobbyStore } from "@/store/lobby.store";
import { useGameStore } from "@/store/game.store";

export function setupWsHandlers(client: IWsClient) {
  const lobbyStore = useLobbyStore();
  const gameStore = useGameStore();

  client.on("open", () => {
    lobbyStore.setWsConnected(true);
  });

  client.on("close", () => {
    lobbyStore.setWsConnected(false);
  });

  client.on(S2C.MATCH_UPDATE, (payload: MatchUpdatePayload) => {
    lobbyStore.onMatchUpdate({ progress: payload.progress, total: payload.total });
  });

  client.on(S2C.GAME_START, (payload: GameStartPayload) => {
    lobbyStore.onGameStart({ roomId: payload.roomId });
    // 预留：后续也可以在这里把玩家/座位写入 gameStore
    gameStore.enterRoom(payload.roomId);
    gameStore.setRoomMeta(payload.players, payload.seatMap);
  });

  client.on(S2C.ROOM_STATE, (payload: any) => {
    // 预留：断线重连/进房间同步
    gameStore.enterRoom(payload.roomId);
    gameStore.setRoomMeta(payload.players, payload.seatMap);
  });

  client.on(S2C.PLAYED, (payload: PlayedPayload) => {
    // 预留：桌面广播“某玩家出了什么牌”
    if (!payload?.roomId || payload.roomId !== gameStore.roomId) return;
    const allowedSuit = new Set(["S", "H", "D", "C", "J"]);
    const allowedRank = new Set([
      "A","K","Q","J","10","9","8","7","6","5","4","3","2","BJ","RJ",
    ]);

    const cards = (payload.cards || [])
      .filter((c) => allowedSuit.has(c.suit) && allowedRank.has(c.rank))
      .map((c) => ({ id: c.id, suit: c.suit as any, rank: c.rank as any }));

    gameStore.setLastPlayedCards(cards as any);
  });

  client.on(S2C.ERROR, (payload: any) => {
    lobbyStore.setLastError(payload?.message || "WS 错误");
  });
}
