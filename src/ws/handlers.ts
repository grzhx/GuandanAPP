import type { IWsClient } from "@/ws/client";
import {
  C2S,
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
import { useUserStore } from "@/store/user.store";
import { wsClient } from "@/ws";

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

  const idToPlayer: Array<{ id: string; name: string; ready?: boolean }> = [];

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

      idToPlayer.push({ id: pid, name, ready: s.ready });
    }
  }

  const players: PlayerBrief[] = idToPlayer.map((p) => ({ id: p.id, name: p.name, ready: p.ready } as any));
  return { roomId: payload.roomId, players, seatMap };
}

export function setupWsHandlers(client: IWsClient) {
  const lobbyStore = useLobbyStore();
  const gameStore = useGameStore();
  const userStore = useUserStore();

  const updateMySeatFromSeatMap = (seatMap: SeatMap) => {
    const selfId = (userStore.user.username || userStore.token || "").toString();
    if (!selfId) return;
    const order: Array<keyof SeatMap> = ["bottom", "left", "top", "right"];
    const idx = order.findIndex((s) => seatMap?.[s]?.toString() === selfId);
    if (idx >= 0) gameStore.setMySeatIndex(idx);
  };

  const syncHandCards = () => {
    const username = userStore.user.username || userStore.token || "";
    const roomId = lobbyStore.roomId || gameStore.roomId;
    if (!roomId || !username) return;
    console.log('[Handler] 同步手牌');
    wsClient.send(C2S.GET_DATA, { action: "get_cards", username, roomId });
  };

  const syncTurnAndCombo = () => {
    const roomId = lobbyStore.roomId || gameStore.roomId;
    if (!roomId) return;
    console.log('[Handler] 同步回合和上次出牌');
    wsClient.send(C2S.GET_DATA, { action: "get_turn", roomId });
    wsClient.send(C2S.GET_DATA, { action: "get_last_combo", roomId });
  };

  client.on("open", () => lobbyStore.setWsConnected(true));
  client.on("close", () => lobbyStore.setWsConnected(false));

  client.on(S2C.MATCH_UPDATE, (payload: MatchUpdatePayload) => {
    lobbyStore.onMatchUpdate({ progress: payload.progress, total: payload.total });
  });

  client.on(S2C.GAME_START, (payload: GameStartPayload) => {
    lobbyStore.onGameStart({ roomId: payload.roomId });
    gameStore.enterRoom(payload.roomId);
    gameStore.setRoomMeta(payload.players as any, payload.seatMap);
    gameStore.setLastPlayedCards([]);
  });

  // ✅ 创建房间返回 token
  client.on(S2C.ROOM_TOKEN, (payload: RoomTokenPayload) => {
    if (payload?.token) lobbyStore.setCreatedToken(payload.token);
  });

  client.on(S2C.ROOM_STATE, (payload: any) => {
    console.log('[Handler] 收到 ROOM_STATE:', payload);
    // ✅ 兼容后端新广播结构：{ roomId, hostId, players:[{seat,uid,ready,online}...] }
    if (payload?.roomId && Array.isArray(payload.players) && typeof payload.players?.[0]?.seat === "number") {
      const mapped = mapRoomBroadcast(payload as RoomInfoBroadcast);
      console.log('[Handler] 映射后的房间数据:', mapped);
      gameStore.enterRoom(mapped.roomId);
      gameStore.setRoomMeta(mapped.players, mapped.seatMap);
      updateMySeatFromSeatMap(mapped.seatMap);
      console.log('[Handler] gameStore.roomId 已设置为:', gameStore.roomId);
      return;
    }

    // ✅ 兼容你旧的 mock/旧结构：{ roomId, players, seatMap }
    if (payload?.roomId && payload?.players && payload?.seatMap) {
      console.log('[Handler] 使用旧结构处理房间数据');
      gameStore.enterRoom(payload.roomId);
      gameStore.setRoomMeta(payload.players, payload.seatMap);
      updateMySeatFromSeatMap(payload.seatMap);
      console.log('[Handler] gameStore.roomId 已设置为:', gameStore.roomId);
    }
  });

  client.on(S2C.ERROR, (payload: any) => {
    const msg = payload?.msg || payload?.message || "WS 错误";
    console.log('[Handler] 收到错误:', msg);
    // ✅ "is your turn" 消息表示轮到自己
    if (msg === "is your turn") {
      console.log('[Handler] 轮到自己出牌');
      syncHandCards();
      // 检查本地 turn 是否是自己
      const mySeat = gameStore.mySeatIndex;
      const currentPlayer = gameStore.currentPlayer;
      if (mySeat !== null && currentPlayer !== null && currentPlayer !== mySeat) {
        console.log('[Handler] 本地 turn 不是自己，同步 turn 和 last_combo');
        syncTurnAndCombo();
      }
      return;
    }
    lobbyStore.setLastError(msg);
  });

  client.on(S2C.GAME_STATE, (payload: any) => {
    if (payload?.roomId) {
      gameStore.enterRoom(payload.roomId);
      lobbyStore.onGameStart({ roomId: payload.roomId });
    }
    gameStore.setGameStarted(!!payload?.game_state);
    // 游戏开始时只同步手牌
    if (payload?.game_state) {
      console.log('[Handler] 游戏开始，同步手牌');
      syncHandCards();
    }
  });

  client.on(S2C.GAME_UPDATE, (payload: any) => {
    console.log('[Handler] 收到 GAME_UPDATE:', payload);
    gameStore.applyGameUpdate(payload);
    
    // 如果有出牌动作，回合自动前进（已在 applyGameUpdate 中处理）
    if (payload?.last_play?.cards?.length || payload?.last_play?.pattern === "PASS") {
      const currentPlayer = gameStore.currentPlayer;
      const mySeat = gameStore.mySeatIndex;
      console.log('[Handler] 出牌动作: currentPlayer=', currentPlayer, 'mySeat=', mySeat);
      
      // 如果当前不轮到自己，触发同步
      if (mySeat !== null && currentPlayer !== null && currentPlayer !== mySeat) {
        console.log('[Handler] 不轮到自己，同步 turn 和 last_combo');
        syncTurnAndCombo();
      }
    }
  });

  // 处理 get_cards 响应
  client.on(S2C.CARDS_DATA, (payload: any) => {
    if (Array.isArray(payload?.cards) && payload.cards.length > 0) {
      gameStore.setHandFromServer(payload.cards as any);
    }
  });

  // 处理 get_last_combo 响应
  client.on(S2C.LAST_COMBO, (payload: any) => {
    if (Array.isArray(payload?.cards)) {
      const cards = (payload.cards as any[]).map((c, idx) => gameStore.serverCardToLocal(c, "combo"));
      gameStore.setLastPlayedCards(cards);
      if (payload?.pattern) gameStore.setLastPlayedLabelFromPattern(payload.pattern);
    }
  });

  // 处理 get_turn 响应
  client.on(S2C.TURN_INFO, (payload: any) => {
    if (typeof payload?.seat === "number") {
      gameStore.currentPlayer = payload.seat;
    }
  });
}
