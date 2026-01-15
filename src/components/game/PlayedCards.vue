<template>
  <div class="played" v-if="cards.length">
    <div v-for="(c, idx) in cards" :key="c.id" class="slot" :style="slotStyle(idx)">
      <div class="scale">
        <CardItem :card="c" :selected="false" />
      </div>
    </div>
  </div>
  <div v-else class="empty">暂无出牌</div>
</template>

<script setup lang="ts">
import CardItem from "@/components/game/CardItem.vue";
import type { Card } from "@/store/game.store";

const props = defineProps<{ cards: Card[] }>();

function slotStyle(idx: number) {
  const step = 34;
  return {
    left: `${idx * step}px`,
    zIndex: idx + 1,
  };
}
</script>

<style scoped>
.played {
  position: relative;
  height: 120px;
  width: min(520px, 92vw);
  margin: 0 auto;
}
.slot {
  position: absolute;
  bottom: 0;
}
.scale {
  transform: scale(0.78);
  transform-origin: bottom left;
}
.empty {
  opacity: 0.8;
}
</style>
