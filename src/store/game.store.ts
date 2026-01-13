// src/store/game.store.ts
import { defineStore } from "pinia";
import type { PlayerBrief, SeatMap } from "@/ws/events";
import { arrangeHand } from "@/utils/handArrange";
export type Suit = "S" | "H" | "D" | "C" | "J"; // J=Joker
export type Rank =
  | "A" | "K" | "Q" | "J" | "10" | "9" | "8" | "7" | "6" | "5" | "4" | "3" | "2"
  | "BJ" | "RJ"; // Black/Red Joker

export interface Card {
  id: string;     // 唯一ID（后端下发时也建议给）
  suit: Suit;
  rank: Rank;
}

export const useGameStore = defineStore("game", {
  state: () => ({
    roomId: "" as string,
    players: [] as PlayerBrief[],
    seatMap: {} as SeatMap,
    levelRank: "2" as Exclude<Rank, "BJ" | "RJ">,//默认级牌为2，后续由后端指定
   //：静态手牌 + 选牌交互 
    handCards: [] as Card[],
    selectedIds: [] as string[],
    lastSelectedIndex: null as number | null,
  }),

  getters: {
   
    arrangedHand: (s) => arrangeHand(s.handCards, s.levelRank),
    seatToPlayer: (s) => (seat: keyof SeatMap) => {
      const pid = s.seatMap?.[seat];
      return s.players.find((p) => p.id === pid);
    },

    selectedSet: (s) => new Set(s.selectedIds),

    selectedCards: (s) => {
      const set = new Set(s.selectedIds);
      return s.handCards.filter((c) => set.has(c.id));
    },
  },

  actions: {
    setLevelRank(r: Exclude<Rank, "BJ" | "RJ">) {
  this.levelRank = r;
   },

    enterRoom(roomId: string) {
      this.roomId = roomId;
    },

    setRoomMeta(players: PlayerBrief[], seatMap: SeatMap) {
      this.players = players || [];
      this.seatMap = seatMap || ({} as SeatMap);
    },

    reset() {
      this.roomId = "";
      this.players = [];
      this.seatMap = {} as SeatMap;

      this.handCards = [];
      this.selectedIds = [];
      this.lastSelectedIndex = null;
    },

    // ===== 预留：后端以后下发手牌，直接用这个写入 =====
    setHandCards(cards: Card[]) {
      this.handCards = cards || [];
      // 防止选中ID失效
      const valid = new Set(this.handCards.map((c) => c.id));
      this.selectedIds = this.selectedIds.filter((id) => valid.has(id));
      if (this.selectedIds.length === 0) this.lastSelectedIndex = null;
    },

    clearSelection() {
      this.selectedIds = [];
      this.lastSelectedIndex = null;
    },

    // 选牌交互：支持 shift 连选范围；ctrl/meta 叠加范围
    toggleSelect(cardId: string, index: number, e?: MouseEvent) {
      const current = new Set(this.selectedIds);

      const shift = !!e?.shiftKey;
      const ctrl = !!(e?.ctrlKey || e?.metaKey);

      if (shift && this.lastSelectedIndex !== null) {
        const a = Math.min(this.lastSelectedIndex, index);
        const b = Math.max(this.lastSelectedIndex, index);
        const rangeIds = this.handCards.slice(a, b + 1).map((c) => c.id);

        if (ctrl) {
          // ctrl/meta + shift：叠加范围
          rangeIds.forEach((id) => current.add(id));
        } else {
          // 只按 shift：用范围替换当前选择
          current.clear();
          rangeIds.forEach((id) => current.add(id));
        }
      } else {
        // 普通点击：单张切换
        if (current.has(cardId)) current.delete(cardId);
        else current.add(cardId);
      }

      this.selectedIds = Array.from(current);
      this.lastSelectedIndex = index;
    },

    // ===== 当前阶段：Mock 一手牌（掼蛋常见每人 27 张）=====
    initMockHand() {
      if (this.handCards.length > 0) return;

      const sample: Array<[Suit, Rank]> = [
        ["S", "A"], ["H", "A"], ["D", "A"], ["C", "A"],
        ["S", "K"], ["H", "K"], ["D", "K"], ["C", "K"],
        ["S", "Q"], ["H", "Q"], ["D", "Q"], ["C", "Q"],
        ["S", "J"], ["H", "J"], ["D", "J"], ["C", "J"],
        ["S", "10"], ["H", "10"], ["D", "10"], ["C", "10"],
        ["S", "9"], ["H", "9"], ["D", "9"],
        ["J", "BJ"], ["J", "RJ"],
        ["S", "2"], ["H", "2"],
      ];

      const cards: Card[] = sample.map(([suit, rank], i) => ({
        id: `mock-${suit}-${rank}-${i}`,
        suit,
        rank,
      }));

      this.handCards = cards;
    },
  },
});
