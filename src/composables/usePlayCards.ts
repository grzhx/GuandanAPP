// src/composables/usePlayCards.ts
import { useGameStore } from "@/store/game.store";
import { wsClient } from "@/ws";
import { getToken } from "@/utils/storage";

// 预留：后端确定事件名后再统一改
const C2S_PLAY_CARDS = "play_cards";

export function usePlayCards() {
  const gameStore = useGameStore();

  async function playSelected() {
    if (gameStore.selectedIds.length === 0) return;

    // ===== 预留：后端 WS 出牌请求 =====
    // 后端建议：校验 token / 房间 / 当前轮到谁 / 牌型合法性等，然后广播 S2C
    // 你现在先发一份占位消息，不影响本地演示
    try {
      wsClient.send(C2S_PLAY_CARDS as any, {
        roomId: gameStore.roomId,
        token: getToken(),               // 若后端不用 token，可删
        cardIds: [...gameStore.selectedIds],
      });
    } catch {
      // 无 WS 或未连上：不阻断本地演示
    }

    // ===== 当前阶段：本地直接出牌落库（后端上线后可改为等待 S2C 回包）=====
    gameStore.playSelectedCardsLocal("self");
  }

  return { playSelected };
}
