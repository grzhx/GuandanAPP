// src/ws/handlers.ts
import type { IWsClient } from "@/ws/client";
import { S2C, type GameStartPayload, type MatchUpdatePayload } from "@/ws/events";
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

  client.on(S2C.ERROR, (payload: any) => {
    lobbyStore.setLastError(payload?.message || "WS 错误");
  });
}
