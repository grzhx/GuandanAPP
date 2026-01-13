<template>
  <div class="hand">
    <div
      v-for="(c, idx) in cards"
      :key="c.id"
      class="slot"
      :style="slotStyle(idx, cards.length)"
      @click="onClick(c.id, idx, $event)"
    >
      <CardItem :card="c" :selected="selectedSet.has(c.id)" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import CardItem from "@/components/game/CardItem.vue";
import type { Card } from "@/store/game.store";

const props = defineProps<{
  cards: Card[];
  selectedIds: string[];
}>();

const emit = defineEmits<{
  (e: "toggle", payload: { id: string; index: number; ev: MouseEvent }): void;
}>();

const selectedSet = computed(() => new Set(props.selectedIds));

function onClick(id: string, index: number, ev: MouseEvent) {
  emit("toggle", { id, index, ev });
}

// 扇形/重叠布局：数量越多越重叠
function slotStyle(index: number, total: number) {
  const n = Math.max(total, 1);
  const mid = (n - 1) / 2;

  // 横向间距（卡越多越挤）
  const step = n <= 13 ? 44 : n <= 20 ? 34 : 26;

  // 扇形角度（总角约 26°）
  const maxDeg = 13;
  const deg = ((index - mid) / mid) * maxDeg || 0;

  // 轻微上弯
  const lift = Math.abs(index - mid) * 1.6;

  return {
    left: `${index * step}px`,
    transform: `rotate(${deg}deg) translateY(${lift}px)`,
    zIndex: index + 1,
  };
}
</script>

<style scoped>
.hand {
  position: relative;
  height: 150px;
  padding-left: 12px;
  padding-right: 12px;
  overflow: visible;
}
.slot {
  position: absolute;
  bottom: 0;
  cursor: pointer;
}
</style>
