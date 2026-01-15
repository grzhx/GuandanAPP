// src/utils/handArrange.ts
import type { Card, Rank, Suit } from "@/store/game.store";

const BASE_RANK_ORDER: Exclude<Rank, "BJ" | "RJ">[] = [
  "A", "K", "Q", "J", "10", "9", "8", "7", "6", "5", "4", "3", "2",
];

// ♠ ♥ ♣ ♦（注意：你内部用 S/H/C/D；D 是方块）
const SUIT_WEIGHT: Record<Suit, number> = {
  S: 0,
  H: 1,
  C: 2,
  D: 3,
  J: 0, // Joker 无花色意义
};

export interface HandColumn {
  key: string;      // 列标识
  label: string;    // 显示点数
  cards: Card[];    // 竖向堆叠：上->下（即数组 0 是最上面）
  isLevel: boolean; // 是否为级牌列
}

function buildRankKey(rank: Rank, levelRank: Exclude<Rank, "BJ" | "RJ">) {
  if (rank === "RJ") return "RJ";
  if (rank === "BJ") return "BJ";
  if (rank === levelRank) return `L:${levelRank}`;
  return rank;
}

function buildRankOrder(levelRank: Exclude<Rank, "BJ" | "RJ">) {
  // RJ > BJ > 级牌 > A K Q ... 2（且把 levelRank 从后面序列里移除）
  const rest = BASE_RANK_ORDER.filter((r) => r !== levelRank);
  return ["RJ", "BJ", `L:${levelRank}`, ...rest];
}

export function arrangeHand(
  cards: Card[],
  levelRank: Exclude<Rank, "BJ" | "RJ">,
) {
  const order = buildRankOrder(levelRank);
  const rankWeight = new Map<string, number>();
  order.forEach((k, i) => rankWeight.set(k, i));

  const sorted = [...cards].sort((a, b) => {
    const ka = buildRankKey(a.rank, levelRank);
    const kb = buildRankKey(b.rank, levelRank);
    const ra = rankWeight.get(ka) ?? 999;
    const rb = rankWeight.get(kb) ?? 999;
    if (ra !== rb) return ra - rb;

    // 同点数：按 ♠♥♣♦（允许重复花色）
    const sa = SUIT_WEIGHT[a.suit] ?? 9;
    const sb = SUIT_WEIGHT[b.suit] ?? 9;
    if (sa !== sb) return sa - sb;

    // 稳定排序兜底
    return a.id.localeCompare(b.id);
  });

  // 分列：同 rankKey 的放同一列
  const map = new Map<string, Card[]>();
  for (const c of sorted) {
    const k = buildRankKey(c.rank, levelRank);
    if (!map.has(k)) map.set(k, []);
    map.get(k)!.push(c);
  }

  const columns: HandColumn[] = [];
  for (const k of order) {
    const colCards = map.get(k);
    if (!colCards || colCards.length === 0) continue;

    const isLevel = k.startsWith("L:");
    const label = isLevel ? levelRank : (k as string);

    // 竖向堆叠要求：上->下为 ♠♥♣♦
    // 我们让数组 0 是最上面的（♠），渲染时会自然从上盖住下
    const cardsTopToBottom = [...colCards].sort((a, b) => {
      const sa = SUIT_WEIGHT[a.suit] ?? 9;
      const sb = SUIT_WEIGHT[b.suit] ?? 9;
      if (sa !== sb) return sa - sb;
      return a.id.localeCompare(b.id);
    });

    columns.push({
      key: k,
      label,
      isLevel,
      cards: cardsTopToBottom,
    });
  }

  // flat：按照“列从左到右、列内从上到下”的顺序展开
  const flat = columns.flatMap((col) => col.cards);

  // indexMap：让点击能找到显示顺序 index（给 shift 连选）
  const indexMap: Record<string, number> = {};
  flat.forEach((c, idx) => (indexMap[c.id] = idx));

  return { columns, flat, indexMap };
}

type ComboType =
  | "joker_bomb"
  | "bomb"
  | "straight_flush"
  | "triplet_seq"
  | "pair_seq"
  | "straight"
  | "triplet"
  | "pair"
  | "single";

interface Combo {
  type: ComboType;
  cards: Card[];
  keyRank: Rank;
}

export function arrangeHandByCombo(
  cards: Card[],
  levelRank: Exclude<Rank, "BJ" | "RJ">,
) {
  const order = buildRankOrder(levelRank);
  const rankWeight = new Map<string, number>();
  order.forEach((k, i) => rankWeight.set(k, i));

  const rankStrength = (rank: Rank) => {
    const key = buildRankKey(rank, levelRank);
    const weight = rankWeight.get(key) ?? 999;
    return order.length - weight;
  };

  const sortBySuit = (list: Card[]) =>
    [...list].sort((a, b) => {
      const sa = SUIT_WEIGHT[a.suit] ?? 9;
      const sb = SUIT_WEIGHT[b.suit] ?? 9;
      if (sa !== sb) return sa - sb;
      return a.id.localeCompare(b.id);
    });

  const sortByStrength = (list: Card[]) =>
    [...list].sort((a, b) => {
      const ra = rankStrength(a.rank);
      const rb = rankStrength(b.rank);
      if (ra !== rb) return rb - ra;
      const sa = SUIT_WEIGHT[a.suit] ?? 9;
      const sb = SUIT_WEIGHT[b.suit] ?? 9;
      if (sa !== sb) return sa - sb;
      return a.id.localeCompare(b.id);
    });

  let remaining = [...cards];
  const combos: Combo[] = [];

  const removeByIds = (ids: Set<string>) => {
    if (ids.size === 0) return;
    remaining = remaining.filter((c) => !ids.has(c.id));
  };

  const takeCardsByRank = (rank: Rank, count: number, suit?: Suit) => {
    const candidates = remaining.filter(
      (c) => c.rank === rank && (!suit || c.suit === suit),
    );
    const picked = sortBySuit(candidates).slice(0, count);
    removeByIds(new Set(picked.map((c) => c.id)));
    return picked;
  };

  const addCombo = (type: ComboType, comboCards: Card[], keyRank: Rank) => {
    if (comboCards.length === 0) return;
    combos.push({ type, cards: comboCards, keyRank });
  };

  const sequenceOrder = BASE_RANK_ORDER;
  const sequenceIndex = new Map<Exclude<Rank, "BJ" | "RJ">, number>();
  sequenceOrder.forEach((r, i) => sequenceIndex.set(r, i));

  const findRankRuns = (
    rankCounts: Map<Exclude<Rank, "BJ" | "RJ">, number>,
    minCount: number,
    minLen: number,
  ) => {
    const runs: Array<Exclude<Rank, "BJ" | "RJ">[]> = [];
    let current: Exclude<Rank, "BJ" | "RJ">[] = [];

    for (const rank of sequenceOrder) {
      if ((rankCounts.get(rank) ?? 0) >= minCount) {
        current.push(rank);
      } else {
        if (current.length >= minLen) runs.push(current);
        current = [];
      }
    }
    if (current.length >= minLen) runs.push(current);
    return runs;
  };

  const pickBestRun = (runs: Array<Exclude<Rank, "BJ" | "RJ">[]>) => {
    let best: Exclude<Rank, "BJ" | "RJ">[] | null = null;
    let bestLen = 0;
    let bestStart = Infinity;

    for (const run of runs) {
      const len = run.length;
      const start = sequenceIndex.get(run[0]) ?? Infinity;
      if (len > bestLen || (len === bestLen && start < bestStart)) {
        best = run;
        bestLen = len;
        bestStart = start;
      }
    }
    return best;
  };

  const pickBestFixedRun = (
    runs: Array<Exclude<Rank, "BJ" | "RJ">[]>,
    fixedLen: number,
  ) => {
    let best: Exclude<Rank, "BJ" | "RJ">[] | null = null;
    let bestStart = Infinity;

    for (const run of runs) {
      if (run.length < fixedLen) continue;
      const start = sequenceIndex.get(run[0]) ?? Infinity;
      if (start < bestStart) {
        best = run;
        bestStart = start;
      }
    }
    return best;
  };

  const sliceRun = (
    run: Exclude<Rank, "BJ" | "RJ">[],
    fixedLen?: number,
  ) => {
    if (!fixedLen || run.length <= fixedLen) return run;
    return run.slice(0, fixedLen);
  };

  const extractStraightFlush = (fixedLen: number) => {
    const collected: Combo[] = [];
    const suits: Suit[] = ["S", "H", "D", "C"];

    for (const suit of suits) {
      while (true) {
        const rankCounts = new Map<Exclude<Rank, "BJ" | "RJ">, number>();
        for (const c of remaining) {
          if (c.suit !== suit) continue;
          if (c.rank === "BJ" || c.rank === "RJ") continue;
          rankCounts.set(c.rank, (rankCounts.get(c.rank) ?? 0) + 1);
        }

        const runs = findRankRuns(rankCounts, 1, fixedLen);
        if (runs.length === 0) break;

        const run = pickBestFixedRun(runs, fixedLen);
        if (!run) break;

        const usedRun = sliceRun(run, fixedLen);
        const picked: Card[] = [];
        for (const rank of usedRun) {
          picked.push(...takeCardsByRank(rank, 1, suit));
        }
        collected.push({
          type: "straight_flush",
          cards: picked,
          keyRank: usedRun[0],
        });
      }
    }
    return collected;
  };

  const extractRankSequence = (
    minCount: number,
    minLen: number,
    type: ComboType,
    fixedLen?: number,
  ) => {
    const collected: Combo[] = [];

    while (true) {
      const rankCounts = new Map<Exclude<Rank, "BJ" | "RJ">, number>();
      for (const c of remaining) {
        if (c.rank === "BJ" || c.rank === "RJ") continue;
        rankCounts.set(c.rank, (rankCounts.get(c.rank) ?? 0) + 1);
      }

      const runs = findRankRuns(rankCounts, minCount, minLen);
      if (runs.length === 0) break;

      const run = fixedLen
        ? pickBestFixedRun(runs, fixedLen)
        : pickBestRun(runs);
      if (!run) break;

      const usedRun = sliceRun(run, fixedLen);
      const picked: Card[] = [];
      for (const rank of usedRun) {
        picked.push(...takeCardsByRank(rank, minCount));
      }
      collected.push({ type, cards: picked, keyRank: usedRun[0] });
    }
    return collected;
  };

  const extractGroups = (count: number, type: ComboType) => {
    const collected: Combo[] = [];
    const byRank = new Map<Rank, Card[]>();
    for (const c of remaining) {
      if (!byRank.has(c.rank)) byRank.set(c.rank, []);
      byRank.get(c.rank)!.push(c);
    }
    const ranks = [...byRank.keys()].sort(
      (a, b) => rankStrength(b) - rankStrength(a),
    );
    for (const rank of ranks) {
      const list = byRank.get(rank)!;
      if (list.length >= count) {
        const picked = takeCardsByRank(rank, count);
        collected.push({ type, cards: picked, keyRank: rank });
      }
    }
    return collected;
  };

  const jokerCards = remaining.filter(
    (c) => c.rank === "BJ" || c.rank === "RJ",
  );
  if (jokerCards.length >= 2) {
    const picked = sortByStrength(jokerCards);
    removeByIds(new Set(picked.map((c) => c.id)));
    addCombo("joker_bomb", picked, "RJ");
  }

  combos.push(...extractStraightFlush(5));
  const byRank = new Map<Rank, Card[]>();
  for (const c of remaining) {
    if (!byRank.has(c.rank)) byRank.set(c.rank, []);
    byRank.get(c.rank)!.push(c);
  }
  for (const [rank, list] of byRank) {
    if (rank === "BJ" || rank === "RJ") continue;
    if (list.length >= 4) {
      const picked = sortBySuit(list);
      removeByIds(new Set(picked.map((c) => c.id)));
      addCombo("bomb", picked, rank);
    }
  }
  combos.push(...extractRankSequence(3, 2, "triplet_seq", 2));
  combos.push(...extractRankSequence(2, 3, "pair_seq", 3));
  combos.push(...extractRankSequence(1, 5, "straight", 5));
  combos.push(...extractGroups(3, "triplet"));
  combos.push(...extractGroups(2, "pair"));

  const singles = sortByStrength(remaining);
  singles.forEach((card) => addCombo("single", [card], card.rank));
  remaining = [];

  const typeWeight: Record<ComboType, number> = {
    joker_bomb: 9,
    bomb: 8,
    straight_flush: 8,
    triplet_seq: 6,
    pair_seq: 5,
    straight: 4,
    triplet: 3,
    pair: 2,
    single: 1,
  };

  const comboScore = (combo: Combo) => {
    const typeScore = typeWeight[combo.type] ?? 0;
    const lenScore = combo.cards.length;
    const rankScore = rankStrength(combo.keyRank);
    return typeScore * 10000 + lenScore * 100 + rankScore;
  };

  const orderedCombos = [...combos].sort(
    (a, b) => comboScore(b) - comboScore(a),
  );

  const columns: HandColumn[] = orderedCombos.map((combo, idx) => ({
    key: `${combo.type}-${idx}`,
    label: combo.type,
    cards: sortByStrength(combo.cards),
    isLevel: false,
  }));

  const flat = columns.flatMap((col) => col.cards);
  const indexMap: Record<string, number> = {};
  flat.forEach((c, idx) => (indexMap[c.id] = idx));

  return { columns, flat, indexMap };
}
