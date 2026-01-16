<template>
  <div class="card" :class="[{ selected }, jokerTheme]">
    <div v-if="level" class="level-mark"></div>
    <div class="corner" :class="{ red: isRed }">
      <div class="rank">{{ rankText }}</div>
      <div class="suit">{{ suitText }}</div>
    </div>

    <div class="center" :class="{ red: isRed, joker: !!jokerTheme }">
      <div v-if="!centerImageError" class="center-overlay" :class="{ red: isRed }">
        <div class="overlay-rank">{{ rankText }}</div>
        <div class="overlay-suit">{{ suitText }}</div>
      </div>
      <img
        v-if="!centerImageError"
        class="center-img"
        :src="centerImageSrc"
        :alt="centerAlt"
        @error="onCenterImgError"
      />
      <template v-else>
        <template v-if="jokerTheme">
          <div class="joker-title">JOKER</div>
          <div class="joker-sub">{{ rankText === "RJ" ? "大王" : "小王" }}</div>
        </template>
        <template v-else>
          {{ suitText }}
        </template>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { Card } from "@/store/game.store";

const props = defineProps<{
  card: Card;
  selected: boolean;
  level?: boolean;
}>();

const isRed = computed(() => props.card.suit === "H" || props.card.suit === "D" || props.card.rank === "RJ");
const jokerTheme = computed(() => {
  if (props.card.rank === "RJ") return "joker-red";
  if (props.card.rank === "BJ") return "joker-black";
  return "";
});

// 图片命名约定：public/card-centers/{rank}.png，例如 2.png、J.png、A.png、BJ.png、RJ.png
const centerImageSrc = computed(() => `/card-centers/${props.card.rank}.png`);
const centerAlt = computed(() => {
  if (props.card.rank === "RJ") return "大王";
  if (props.card.rank === "BJ") return "小王";
  return `牌面 ${props.card.rank}`;
});
const centerImageError = ref(false);
watch(
  () => props.card.rank,
  () => {
    centerImageError.value = false;
  }
);
function onCenterImgError() {
  centerImageError.value = true;
}

const suitText = computed(() => {
  switch (props.card.suit) {
    case "S": return "♠";
    case "H": return "♥";
    case "D": return "♦";
    case "C": return "♣";
    case "J": return "JOKER";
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
  box-shadow:
    0 6px 14px #00000012,
    0 1px 0 rgba(255,255,255,0.6) inset;
  position: relative;

  /* 增强防选中兼容性 */
  user-select: none;
  -webkit-user-select: none;

  transition: transform 120ms ease, border-color 120ms ease, box-shadow 120ms ease;
}

.card.selected {
  transform: translateY(-14px);
  border-color: #ffce73;
  box-shadow:
    0 14px 24px rgba(0,0,0,0.18),
    0 0 0 2px rgba(255, 206, 115, 0.45),
    0 0 18px rgba(255, 206, 115, 0.75);
}
.card.joker-red {
  background: linear-gradient(180deg, #ffe9e9, #ffd2d2);
  border: 1px solid #e45a5a;
  box-shadow: 0 6px 14px #e45a5a33;
}
.card.joker-black {
  background: linear-gradient(180deg, #f0f1f4, #d5d8df);
  border: 1px solid #3a3f4a;
  box-shadow: 0 6px 14px #3a3f4a33;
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
  font-size: 13px;
}
.suit {
  margin-top: 2px;
  font-size: 12px;
}

.center {
  position: absolute;
  position: absolute;
  left: 50%;
  top: 52%;
  transform: translate(-50%, -50%);
  width: 74%;
  height: 62%;
  border-radius: 8px;
  overflow: hidden;
  display: grid;
  place-items: center;
  text-align: center;
  box-shadow: 0 6px 14px rgba(0,0,0,0.18);
}
.center-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.center.red {
  color: #d93131;
}
.center.joker {
  text-align: center;
  line-height: 1.1;
  font-family: "Bungee", "Noto Sans SC", sans-serif;
  letter-spacing: 1px;
}
.center-overlay {
  position: absolute;
  left: 6px;
  top: 6px;
  text-align: left;
  z-index: 2;
}
.center-overlay.red {
  color: #d93131;
}
.overlay-rank {
  font-weight: 900;
  font-size: 14px;
  line-height: 1;
}
.overlay-suit {
  margin-top: 2px;
  font-size: 12px;
  line-height: 1;
}
.joker-title {
  font-size: 16px;
  font-weight: 900;
  letter-spacing: 2px;
}
.joker-sub {
  margin-top: 4px;
  font-size: 14px;
  font-weight: 800;
}
</style>
