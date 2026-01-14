<template>
  <div class="card" :class="{ selected }">
    <div v-if="level" class="level-mark"></div>
    <div class="corner" :class="{ red: isRed }">
      <div class="rank">{{ rankText }}</div>
      <div class="suit">{{ suitText }}</div>
    </div>

    <div class="center" :class="{ red: isRed }">
      {{ suitText }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { Card } from "@/store/game.store";

const props = defineProps<{
  card: Card;
  selected: boolean;
  level?: boolean;
}>();

const isRed = computed(() => props.card.suit === "H" || props.card.suit === "D" || props.card.rank === "RJ");

const suitText = computed(() => {
  switch (props.card.suit) {
    case "S": return "♠";
    case "H": return "♥";
    case "D": return "♦";
    case "C": return "♣";
    case "J": return "🃏";
    default: return "";
  }
});

const rankText = computed(() => {
  if (props.card.rank === "BJ") return "BJ";
  if (props.card.rank === "RJ") return "RJ";
  return props.card.rank;
});
</script>

<style scoped>
.level-mark {
  position: absolute;
  left: 6px;
  top: 6px;
  width: 18px;
  height: 18px;
}
.level-mark::before {
  content: "";
  position: absolute;
  left: 0;
  top: 8px;
  width: 18px;
  height: 2px;
  background: rgba(0,0,0,0.55);
  transform: rotate(-35deg);
  border-radius: 2px;
}

.card {
  width: 72px;
  height: 104px;
  border-radius: 10px;
  background: #fff;
  border: 1px solid #00000020;
  box-shadow: 0 6px 14px #00000012;
  position: relative;

  /* 增强防选中兼容性 */
  user-select: none;
  -webkit-user-select: none;

  transition: transform 120ms ease, border-color 120ms ease, box-shadow 120ms ease;
}

.card.selected {
  transform: translateY(-14px);
  border-color: #409eff;
  box-shadow: 0 10px 18px #409eff22;
}

.corner {
  position: absolute;
  top: 8px;
  left: 8px;
  line-height: 1;
  color: #111;
}
.corner.red {
  color: #d93131;
}
.rank {
  font-weight: 800;
  font-size: 14px;
}
.suit {
  margin-top: 4px;
  font-size: 14px;
}

.center {
  position: absolute;
  left: 50%;
  top: 52%;
  transform: translate(-50%, -50%);
  font-size: 32px;
  color: #111;
  opacity: 0.9;
}
.center.red {
  color: #d93131;
}
</style>