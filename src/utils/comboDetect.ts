// src/utils/comboDetect.ts
// 仅用于“展示/特效触发”的牌型识别（不用于出牌合法性校验）
// 目标：给出一个稳定、可读的 label，便于桌面中央显示、以及后续触发出牌特效。

export type ComboKey =
  | "joker_bomb"
  | "bomb"
  | "straight_flush"
  | "triplet_seq"
  | "pair_seq"
  | "straight"
  | "triplet"
  | "pair"
  | "single"
  | "unknown";

export interface SimpleCard {
  suit: string;
  rank: string;
}

// 用于顺子/连对/连三连续性的近似判断。
// 注意：不同地区掼蛋规则可能存在差异；这里仅用于 UI 展示。
const BASE_ORDER = ["A", "K", "Q", "J", "10", "9", "8", "7", "6", "5", "4", "3", "2"];
const ORDER_INDEX = new Map<string, number>(BASE_ORDER.map((r, i) => [r, i]));

function isConsecutive(indices: number[]) {
  const arr = [...new Set(indices)].sort((a, b) => a - b);
  if (arr.length <= 1) return true;
  for (let i = 1; i < arr.length; i++) {
    if (arr[i] !== arr[i - 1] + 1) return false;
  }
  return true;
}

function rankIndex(rank: string) {
  return ORDER_INDEX.get(rank) ?? null;
}

export function detectCombo(cards: SimpleCard[], _levelRank: string): { key: ComboKey; label: string } {
  const n = cards.length;
  if (n === 0) return { key: "unknown", label: "" };

  const ranks = cards.map((c) => c.rank);

  // 王炸：全部是 Joker（支持 2+ 张；双副牌也可工作）
  const allJoker = ranks.every((r) => r === "BJ" || r === "RJ");
  if (allJoker && n >= 2) return { key: "joker_bomb", label: "王炸" };

  const byRank = new Map<string, number>();
  for (const r of ranks) byRank.set(r, (byRank.get(r) ?? 0) + 1);
  const uniqRanks = [...byRank.keys()];
  const allSameRank = uniqRanks.length === 1;

  // 炸弹：同点数且张数>=4（双副牌可能会更长）
  if (allSameRank && n >= 4) return { key: "bomb", label: `炸弹×${n}` };

  if (n === 1) return { key: "single", label: "单张" };
  if (n === 2 && allSameRank) return { key: "pair", label: "对子" };
  if (n === 3 && allSameRank) return { key: "triplet", label: "三条" };

  // 以下牌型暂不考虑 Joker 参与（仅做近似展示）
  const noJoker = cards.filter((c) => c.rank !== "BJ" && c.rank !== "RJ");
  if (noJoker.length !== n) return { key: "unknown", label: `牌组×${n}` };

  // 顺子/同花顺：至少 5 张，点数不重复且连续
  const uniqNoJoker = new Set(noJoker.map((c) => c.rank));
  const indices = noJoker.map((c) => rankIndex(c.rank)).filter((x): x is number => x !== null);
  if (indices.length === n && uniqNoJoker.size === n && n >= 5 && isConsecutive(indices)) {
    const sameSuit = noJoker.every((c) => c.suit === noJoker[0].suit);
    if (sameSuit && n === 5) return { key: "straight_flush", label: "同花顺" };
    return { key: "straight", label: n === 5 ? "顺子" : `顺子×${n}` };
  }

  // 连对：n 为偶数，且每个点数都是 2 张，至少 3 个点数，并且点数连续
  if (n >= 6 && n % 2 === 0) {
    const ok = uniqRanks.length >= 3 && uniqRanks.every((r) => (byRank.get(r) ?? 0) === 2);
    if (ok) {
      const idxs = uniqRanks.map((r) => rankIndex(r)).filter((x): x is number => x !== null);
      if (idxs.length === uniqRanks.length && isConsecutive(idxs)) {
        return { key: "pair_seq", label: `连对×${uniqRanks.length}` };
      }
    }
  }

  // 连三（钢板/连三）：n 为 3 的倍数，且每个点数都是 3 张，至少 2 个点数，并且点数连续
  if (n >= 6 && n % 3 === 0) {
    const ok = uniqRanks.length >= 2 && uniqRanks.every((r) => (byRank.get(r) ?? 0) === 3);
    if (ok) {
      const idxs = uniqRanks.map((r) => rankIndex(r)).filter((x): x is number => x !== null);
      if (idxs.length === uniqRanks.length && isConsecutive(idxs)) {
        return { key: "triplet_seq", label: `连三×${uniqRanks.length}` };
      }
    }
  }

  return { key: "unknown", label: `牌组×${n}` };
}
