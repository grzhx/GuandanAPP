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
