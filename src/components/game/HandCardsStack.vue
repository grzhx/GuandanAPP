<!-- 以下为竖堆理牌组件 -->
<template>
  <div class="hand-stack">
    <div
      v-for="(col, colIdx) in columns"
      :key="col.key"
      class="col"
      :style="colStyle(colIdx)"
    >
      <!-- <div class="col-label" :class="{ level: col.isLevel }">{{ col.label }}</div> -->

      <div class="pile">
        <div
          v-for="(c, i) in col.cards"
          :key="c.id"
          class="cell"
          :style="cellStyle(i, col.cards.length)"
          @click="onClick(c.id, $event)"
        >
          <CardItem
            :card="c"
            :selected="selectedSet.has(c.id)"
            :level="isLevelCard(c, col)"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import CardItem from "@/components/game/CardItem.vue";
import type { Card, Rank } from "@/store/game.store";
import type { HandColumn } from "@/utils/handArrange";

const props = defineProps<{
  columns: HandColumn[];
  selectedIds: string[];
  indexMap: Record<string, number>;
  levelRank: Exclude<Rank, "BJ" | "RJ">;
}>();

const emit = defineEmits<{
  (e: "toggle", payload: { id: string; index: number; ev: MouseEvent }): void;
}>();

const selectedSet = computed(() => new Set(props.selectedIds));

function onClick(id: string, ev: MouseEvent) {
  const index = props.indexMap[id] ?? 0;
  emit("toggle", { id, index, ev });
}

function isLevelCard(card: Card, col: HandColumn) {
  // 级牌：rank==levelRank 且不是 Joker
  return col.isLevel && card.rank === props.levelRank && card.suit !== "J";
}

function colStyle(colIdx: number) {
  const step = 86; // 列间距
  return { left: `${colIdx * step}px` };
}

// 竖向堆叠：数组 0 是最上面（♠），最后一个在最底
function cellStyle(i: number, total: number) {
  const stackStep = 22; // 叠牌高度
  const bottom = (total - 1 - i) * stackStep;
  return { bottom: `${bottom}px`, zIndex: i + 1 };
}
</script>

<style scoped>
.hand-stack {
  position: relative;
  height: 190px;
  overflow: visible;
  padding: 10px 12px;
}

/* 一列就是一个点数 */
.col {
  position: absolute;
  bottom: 0;
  width: 72px; /* 单张牌宽度一致 */
}

/* 列头标签 */
/* .col-label{
  position: absolute;
  top: -26px;
  left: 50%;
  transform: translateX(-50%);
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 800;
  background: rgba(255,255,255,0.22);
  border: 1px solid rgba(255,255,255,0.18);
  color: rgba(255,255,255,0.9);
  backdrop-filter: blur(10px);
}
.col-label.level{
  background: rgba(255, 210, 70, 0.25);
  border-color: rgba(255, 210, 70, 0.35);
} */

.pile {
  position: relative;
  height: 160px;
}

.cell {
  position: absolute;
  left: 0;
  cursor: pointer;
}
</style>
