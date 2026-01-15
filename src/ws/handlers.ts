import type { IWsClient } from "@/ws/client";
import {
  S2C,
  type GameStartPayload,
  type MatchUpdatePayload,
  type RoomTokenPayload,
  type RoomInfoBroadcast,
  type PlayerBrief,
  type SeatMap,
} from "@/ws/events";
import { useLobbyStore } from "@/store/lobby.store";
import { useGameStore } from "@/store/game.store";

const seatIndexToKey = (i: number): keyof SeatMap | null => {
  // 约定：0 bottom，1 left，2 top，3 right（你也可按后端/前端实际调整）
  if (i === 0) return "bottom";
  if (i === 1) return "left";
  if (i === 2) return "top";
  if (i === 3) return "right";
  return null;
};

function mapRoomBroadcast(payload: RoomInfoBroadcast): { roomId: string; players: PlayerBrief[]; seatMap: SeatMap } {
  const seatMap: SeatMap = { bottom: "", left: "", top: "", right: "" };

  const idToName = new Map<string, string>();

  for (const s of payload.players || []) {
    const key = seatIndexToKey(s.seat);
    if (!key) continue;

    if (s.uid && s.uid !== 0) {
      const pid = String(s.uid);
      seatMap[key] = pid;

      // 后端广播里没有 username，这里用 uid/座位生成一个可展示名字
      const name =
        s.uid === payload.hostId
          ? `房主(${pid})`
          : `玩家${s.seat + 1}(${pid})`;

      idToName.set(pid, name);
    }
  }

  const players: PlayerBrief[] = Array.from(idToName.entries()).map(([id, name]) => ({ id, name }));
  return { roomId: payload.roomId, players, seatMap };
}

export function setupWsHandlers(client: IWsClient) {
  const lobbyStore = useLobbyStore();
  const gameStore = useGameStore();

  client.on("open", () => lobbyStore.setWsConnected(true));
  client.on("close", () => lobbyStore.setWsConnected(false));

  client.on(S2C.MATCH_UPDATE, (payload: MatchUpdatePayload) => {
    lobbyStore.onMatchUpdate({ progress: payload.progress, total: payload.total });
  });

  client.on(S2C.GAME_START, (payload: GameStartPayload) => {
    lobbyStore.onGameStart({ roomId: payload.roomId });
    gameStore.enterRoom(payload.roomId);
    gameStore.setRoomMeta(payload.players, payload.seatMap);
  });

  // ✅ 创建房间返回 token
  client.on(S2C.ROOM_TOKEN, (payload: RoomTokenPayload) => {
    if (payload?.token) lobbyStore.setCreatedToken(payload.token);
  });

  client.on(S2C.ROOM_STATE, (payload: any) => {
    // ✅ 兼容后端新广播结构：{ roomId, hostId, players:[{seat,uid,ready,online}...] }
    if (payload?.roomId && Array.isArray(payload.players) && typeof payload.players?.[0]?.seat === "number") {
      const mapped = mapRoomBroadcast(payload as RoomInfoBroadcast);
      gameStore.enterRoom(mapped.roomId);
      gameStore.setRoomMeta(mapped.players, mapped.seatMap);
      return;
    }

    // ✅ 兼容你旧的 mock/旧结构：{ roomId, players, seatMap }
    if (payload?.roomId && payload?.players && payload?.seatMap) {
      gameStore.enterRoom(payload.roomId);
      gameStore.setRoomMeta(payload.players, payload.seatMap);
    }
  });

  client.on(S2C.ERROR, (payload: any) => {
    // ✅ 兼容后端 msg 字段
    lobbyStore.setLastError(payload?.msg || payload?.message || "WS 错误");
  });
  client.on(S2C.ROOM_TOKEN, (payload: any) => {
  lobbyStore.setCreatedToken?.(payload.token); // 你 lobby.store.ts 里需要加 createdToken
});

client.on(S2C.ROOM_STATE, (payload: any) => {
  // payload: { roomId, hostId, players:[{seat,uid,ready,online}] }
  const seatMap: any = { bottom: "", left: "", top: "", right: "" };
  const players: any[] = [];

  const seatKey = (i: number) => (i === 0 ? "bottom" : i === 1 ? "left" : i === 2 ? "top" : "right");

  for (const p of payload.players || []) {
    if (p.uid && p.uid !== 0) {
      const id = String(p.uid);
      seatMap[seatKey(p.seat)] = id;
      players.push({ id, name: p.uid === payload.hostId ? `房主(${id})` : `玩家${p.seat + 1}(${id})` });
    }
  }

  gameStore.enterRoom(payload.roomId);
  gameStore.setRoomMeta(players, seatMap);
});

client.on(S2C.GAME_STATE, () => {
  // 收到 {game_state:true}：表示游戏开始
  // 你可以在这里设置一个 started 标志或做路由跳转
});

}
