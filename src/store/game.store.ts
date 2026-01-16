// src/store/game.store.ts
import { defineStore } from "pinia";
import type { PlayerBrief, SeatMap } from "@/ws/events";
import { arrangeHand, arrangeHandByCombo } from "@/utils/handArrange";
import { detectCombo } from "@/utils/comboDetect";
import { isWsMockEnabled } from "@/utils/mock";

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

export interface PlayerState {
  id: string;
  name: string;
  ready?: boolean;
}

export interface ServerCard {
  color: string;
  number: number;
}

export const useGameStore = defineStore("game", {
  state: () => ({
    roomId: "" as string,
    players: [] as PlayerState[],
    seatMap: {} as SeatMap,
    currentPlayer: null as number | null,
    levelRank: "2" as Exclude<Rank, "BJ" | "RJ">, // 默认级牌为2
    arrangeMode: "rank" as ArrangeMode,
    manualTailIds: [] as string[], // 自主理牌：被挪到“末尾单张区”的牌（按顺序）
    lastPlayedCards: [] as Card[],
    lastPlayedLabel: "" as string,
    gameStarted: false as boolean,
    handDealt: false as boolean,
    seatHands: {} as Record<keyof SeatMap, Card[]>,
    tableComp: [] as Card[][],
    mySeatIndex: null as number | null,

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
    buildDeck() {
      const suits: Suit[] = ["S", "H", "D", "C"];
      const ranks: Rank[] = ["A", "K", "Q", "J", "10", "9", "8", "7", "6", "5", "4", "3", "2"];
      const deck: Card[] = [];
      for (let copy = 0; copy < 2; copy++) {
        for (const suit of suits) {
          for (const rank of ranks) {
            deck.push({ id: `d${copy}-${suit}-${rank}-${deck.length}`, suit, rank });
          }
        }
        deck.push({ id: `d${copy}-J-BJ-${deck.length}`, suit: "J", rank: "BJ" });
        deck.push({ id: `d${copy}-J-RJ-${deck.length}`, suit: "J", rank: "RJ" });
      }
      return deck;
    },

    shuffleDeck(cards: Card[]) {
      const arr = [...cards];
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    },

    dealHands() {
      const deck = this.shuffleDeck(this.buildDeck());
      const seats: Array<keyof SeatMap> = ["bottom", "left", "top", "right"];
      const seatHands: Record<keyof SeatMap, Card[]> = {
        bottom: [],
        left: [],
        top: [],
        right: [],
      };
      seats.forEach((seat, idx) => {
        seatHands[seat] = deck.slice(idx * 27, (idx + 1) * 27);
      });
      this.seatHands = seatHands;
      this.handDealt = true;
      // 默认自己是 bottom
      this.setHandCards(seatHands.bottom);
    },

    ensureDealt() {
      if (this.handDealt || !isWsMockEnabled()) return;
      this.dealHands();
    },

    serverCardToLocal(card: ServerCard, uid: string) {
      const colorMap: Record<string, Suit> = {
        Spade: "S",
        Heart: "H",
        Diamond: "D",
        Club: "C",
        Joker: "J",
      };
      const numberMap: Record<number, Rank> = {
        1: "A",
        13: "K",
        12: "Q",
        11: "J",
        10: "10",
        9: "9",
        8: "8",
        7: "7",
        6: "6",
        5: "5",
        4: "4",
        3: "3",
        14: "2",
        15: "BJ",
        16: "RJ",
      };
      const suit = colorMap[card.color] ?? "J";
      const rank = numberMap[card.number] ?? "2";
      return {
        id: `srv-${uid}-${suit}-${rank}-${Math.random().toString(36).slice(2, 8)}`,
        suit,
        rank: rank as Rank,
      } as Card;
    },

    removeCardsByValue(cards: ServerCard[]) {
      const pool = [...this.handCards];
      for (const c of cards) {
        const suit = this.serverCardToLocal(c, "tmp").suit;
        const rank = this.serverCardToLocal(c, "tmp").rank;
        const idx = pool.findIndex((p) => p.suit === suit && p.rank === rank);
        if (idx >= 0) pool.splice(idx, 1);
      }
      this.setHandCards(pool);
    },

    setHandFromServer(cards: ServerCard[]) {
      if (!Array.isArray(cards) || cards.length === 0) return;
      const mapped = (cards || []).map((c, idx) => {
        const local = this.serverCardToLocal(c, "self");
        return { ...local, id: `${local.id}-${idx}` };
      });
      this.setHandCards(mapped);
      this.handDealt = true;
    },

    setTableComp(comp: Array<ServerCard[] | null>) {
      const mapped: Card[][] = [];
      for (let i = 0; i < 4; i++) {
        const group = comp?.[i];
        if (!group) {
          mapped[i] = [];
          continue;
        }
        mapped[i] = group.map((c, idx) => {
          const local = this.serverCardToLocal(c, String(i));
          return { ...local, id: `${local.id}-${idx}` };
        });
      }
      this.tableComp = mapped;
    },

    applyGameUpdate(payload: any) {
      if (typeof payload?.current_player === "number") {
        this.currentPlayer = payload.current_player;
      }

      if (typeof payload?.game_state === "boolean" || typeof payload?.started === "boolean") {
        this.setGameStarted(!!(payload.game_state ?? payload.started));
      }

      if (payload?.last_play?.cards?.length) {
        const uid = String(payload.last_play.player ?? "");
        const cards = (payload.last_play.cards as ServerCard[]).map((c) => this.serverCardToLocal(c, uid));
        this.setLastPlayedCards(cards);
        this.setLastPlayedLabelFromPattern(payload.last_play.pattern);

        // 手牌扣减交由后端状态同步，这里不再本地移除，避免与后端顺序/映射不一致
      } else if (payload?.last_play?.pattern === "PASS") {
        this.setLastPlayedLabelFromPattern("PASS");
      }

      if (Array.isArray(payload?.comp)) {
        this.setTableComp(payload.comp as any);
      }

      if (Array.isArray(payload.finished_players)) {
        // 可在此设置胜利等状态（暂不处理）
      }
    },

    setLevelRank(r: Exclude<Rank, "BJ" | "RJ">) {
      this.levelRank = r;
    },
    setGameStarted(started: boolean) {
      this.gameStarted = started;
    },
    setMySeatIndex(seat: number | null) {
      this.mySeatIndex = seat;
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
  console.log('[GameStore] enterRoom 被调用, roomId:', roomId);
  this.roomId = roomId;
  console.log('[GameStore] this.roomId 已设置为:', this.roomId);
  this.lastPlayedCards = [];
  this.manualTailIds = []; 
  this.currentPlayer = null;
  this.mySeatIndex = null;
},

    setRoomMeta(players: PlayerBrief[], seatMap: SeatMap) {
      this.players = (players as any as PlayerState[]) || [];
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
      this.currentPlayer = null;
      this.arrangeMode = "rank";
      this.lastPlayedCards = [];
      this.lastPlayedLabel = "";
      this.manualTailIds = [];
      this.handCards = [];
      this.selectedIds = [];
      this.lastSelectedIndex = null;
      this.gameStarted = false;
      this.handDealt = false;
      this.seatHands = {} as Record<keyof SeatMap, Card[]>;
      this.mySeatIndex = null;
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

    setLastPlayedLabelFromPattern(pattern?: string) {
      if (!pattern) return;
      const map: Record<string, string> = {
        PAIR: "对子",
        SINGLE: "单张",
        TRIPLET: "三条",
        STRAIGHT: "顺子",
        BOMB: "炸弹",
        JOKER_BOMB: "王炸",
        STRAIGHT_FLUSH: "同花顺",
      };
      this.lastPlayedLabel = map[pattern] || pattern;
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
