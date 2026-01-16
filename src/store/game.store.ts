// src/store/game.store.ts
import { defineStore } from "pinia";
import type { PlayerBrief, SeatMap } from "@/ws/events";
import { arrangeHand, arrangeHandByCombo } from "@/utils/handArrange";
import { detectCombo } from "@/utils/comboDetect";

export type Suit = "S" | "H" | "D" | "C" | "J"; // J=Joker
export type Rank =
    | "A" | "K" | "Q" | "J" | "10" | "9" | "8" | "7" | "6" | "5" | "4" | "3" | "2"
    | "BJ" | "RJ"; // Black/Red Joker
export type ArrangeMode = "rank" | "combo";

export interface Card {
  id: string;     // 唯一ID
  suit: Suit;
  rank: Rank;
}

export const useGameStore = defineStore("game", {
  state: () => ({
    roomId: "" as string,
    players: [] as PlayerBrief[],
    seatMap: {} as SeatMap,
    levelRank: "2" as Exclude<Rank, "BJ" | "RJ">, // 默认级牌为2
    arrangeMode: "rank" as ArrangeMode,
    manualTailIds: [] as string[], // 自主理牌：被挪到“末尾单张区”的牌（按顺序）
    lastPlayedCards: [] as Card[],
    lastPlayedLabel: "" as string,

    // 手牌数据
    handCards: [] as Card[],
    selectedIds: [] as string[],
    lastSelectedIndex: null as number | null,
  }),
getters: {
  // 返回结构: { columns, flat, indexMap }
  arrangedHand: (s) => {
    const isCard = (x: Card | undefined): x is Card => x !== undefined;

    // 1) 把尾部自主理牌的牌，从主体理牌中剔除
    const tailSet = new Set(s.manualTailIds);
    const baseCards = s.handCards.filter((card) => !tailSet.has(card.id));

    // 2) 主体按你原有逻辑 rank / combo 理牌
    const base =
      s.arrangeMode === "combo"
        ? arrangeHandByCombo(baseCards, s.levelRank)
        : arrangeHand(baseCards, s.levelRank);

    // 3) 取出尾部牌（按 manualTailIds 顺序），并过滤掉 undefined
    const idToCard = new Map(s.handCards.map((card) => [card.id, card] as const));
    const tailCards: Card[] = s.manualTailIds
      .map((id) => idToCard.get(id))
      .filter(isCard);

    // 没有尾部自主理牌，直接返回
    if (tailCards.length === 0) return base;

    // ✅ 4) 尾部改为“一个牌堆”：1 个 column，cards 多张
    const tailColumn = {
      label: `__tail_stack__${tailCards.length}`, // 唯一标识，避免 key 冲突
      isLevel: tailCards.some((c) => c.rank === s.levelRank),
      cards: tailCards, // ✅ 堆叠显示的关键：多张放在同一列
    };

    const columns = [...base.columns, tailColumn];
    const flat: Card[] = columns.flatMap((col) => col.cards);

    const indexMap: Record<string, number> = {};
    flat.forEach((card, i) => (indexMap[card.id] = i));

    return { columns, flat, indexMap };
  },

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
manualArrangeSelectedToEnd() {
  if (this.selectedIds.length === 0) return;

  const selectedSet = new Set(this.selectedIds);

  // 按“当前显示顺序”移动到末尾（更符合玩家直觉）
  const orderedIds = this.arrangedHand.flat
    .filter((c) => selectedSet.has(c.id))
    .map((c) => c.id);

  if (orderedIds.length === 0) return;

  // 先把这些牌从 tail 中剔除，再按顺序追加到末尾（实现“移动到最后”）
  const kept = this.manualTailIds.filter((id) => !selectedSet.has(id));
  const existed = new Set(kept);

  for (const id of orderedIds) {
    if (!existed.has(id)) {
      kept.push(id);
      existed.add(id);
    } else {
      // 如果已存在（理论上不应），也确保移到最后
      const idx = kept.indexOf(id);
      if (idx >= 0) {
        kept.splice(idx, 1);
        kept.push(id);
      }
    }
  }

  this.manualTailIds = kept;

  // 防止 shift 连选 index 混乱（可选，但建议）
  this.lastSelectedIndex = null;
},
restoreArrange() {
  this.manualTailIds = [];
  this.setArrangeMode("rank"); // ✅ 回到“按牌点数大小”排列
},

    setArrangeMode(mode: ArrangeMode) {
      this.arrangeMode = mode;
      this.lastSelectedIndex = null;
    },

    toggleArrangeMode() {
      this.setArrangeMode(this.arrangeMode === "combo" ? "rank" : "combo");
    },

    enterRoom(roomId: string) {
  this.roomId = roomId;
  this.lastPlayedCards = [];
  this.manualTailIds = []; 
},

    setRoomMeta(players: PlayerBrief[], seatMap: SeatMap) {
      this.players = players || [];
      this.seatMap = seatMap || ({} as SeatMap);
    },
reconcileManualTail() {
  const valid = new Set(this.handCards.map((c) => c.id));
  this.manualTailIds = this.manualTailIds.filter((id) => valid.has(id));
},

    reset() {
      this.roomId = "";
      this.players = [];
      this.seatMap = {} as SeatMap;
      this.arrangeMode = "rank";
      this.lastPlayedCards = [];
      this.lastPlayedLabel = "";
      this.manualTailIds = []; 
      this.handCards = [];
      this.selectedIds = [];
      this.lastSelectedIndex = null;
    },

    setHandCards(cards: Card[]) {
      this.handCards = cards || [];
      // 防止选中ID失效
      const valid = new Set(this.handCards.map((c) => c.id));
      this.selectedIds = this.selectedIds.filter((id) => valid.has(id));
      if (this.selectedIds.length === 0) this.lastSelectedIndex = null;
      this.reconcileManualTail();
    },

    clearSelection() {
      this.selectedIds = [];
      this.lastSelectedIndex = null;
    },

    setLastPlayedCards(cards: Card[]) {
      const safe = cards || [];
      this.lastPlayedCards = safe;
      this.lastPlayedLabel = safe.length ? detectCombo(safe, this.levelRank).label : "";
    },

    playSelected() {
  if (this.selectedIds.length === 0) return [] as Card[];
  const selectedSet = new Set(this.selectedIds);

  const ordered = this.arrangedHand.flat.filter((c) => selectedSet.has(c.id));
  this.lastPlayedCards = ordered;

  // 从手牌移除
  this.handCards = this.handCards.filter((c) => !selectedSet.has(c.id));

  // 新增：从自主理牌尾部列表里也移除
  this.manualTailIds = this.manualTailIds.filter((id) => !selectedSet.has(id));

  this.clearSelection();
  return ordered;
},

    playSelectedCardsLocal(_from?: string) {
      const played = this.playSelected();
      if (played.length === 0) return [] as Card[];

      this.lastPlayedLabel = detectCombo(played, this.levelRank).label;
      return played;
    },

    // 【关键】批量设置选中ID（用于框选）
    setSelectedIds(ids: string[]) {
      // 框选返回的顺序不固定，这里按照当前“展示顺序”稳定排序
      const indexMap = this.arrangedHand.indexMap;
      const uniq = Array.from(new Set(ids));
      uniq.sort((a, b) => (indexMap[a] ?? 1e9) - (indexMap[b] ?? 1e9));
      this.selectedIds = uniq;
    },

    // 选牌交互
    toggleSelect(cardId: string, index: number, e?: MouseEvent) {
      const current = new Set(this.selectedIds);
      const shift = !!e?.shiftKey;
      const ctrl = !!(e?.ctrlKey || e?.metaKey);

      if (shift && this.lastSelectedIndex !== null) {
        // Shift 连选逻辑：基于 arrangedHand.flat 的顺序
        const flatCards = this.arrangedHand.flat;
        const a = Math.min(this.lastSelectedIndex, index);
        const b = Math.max(this.lastSelectedIndex, index);

        const rangeIds = flatCards.slice(a, b + 1).map((c) => c.id);

        if (ctrl) {
          rangeIds.forEach((id) => current.add(id));
        } else {
          current.clear();
          rangeIds.forEach((id) => current.add(id));
        }
      } else {
        // 普通点击 / Ctrl 点击
        if (ctrl) {
          if (current.has(cardId)) current.delete(cardId);
          else current.add(cardId);
        } else {
          // 普通点击：只选中这一张（除非它已经是唯一选中且你想点击取消，这里采用标准逻辑：点一张就只选它）
          if (current.has(cardId) && current.size === 1) {
            current.clear();
          } else {
            current.clear();
            current.add(cardId);
          }
        }
      }

      this.selectedIds = Array.from(current);
      this.lastSelectedIndex = index;
    },

    // Mock 数据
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

      this.handCards = sample.map(([suit, rank], i) => ({
        id: `mock-${suit}-${rank}-${i}`,
        suit,
        rank,
      }));
    },
  },
});
