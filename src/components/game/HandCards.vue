<template>
  <div
      class="hand"
      ref="containerRef"
      @mousedown="handleMouseDown"
  >
    <div
        v-for="(c, idx) in gameStore.arrangedHand.flat"
        :key="c.id"
        class="slot"
        :style="slotStyle(idx, gameStore.arrangedHand.flat.length)"
        :ref="(el) => setCardRef(el, c.id)"
        :data-card-id="c.id"
        :data-card-index="idx"
    >
      <CardItem
          :card="c"
          :selected="gameStore.selectedSet.has(c.id)"
          :style="{ pointerEvents: 'none' }"
      />
    </div>

    <Teleport to="body">
      <div
          v-if="selectionBox.visible"
          class="selection-mask"
          :style="selectionBoxStyle"
      ></div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onBeforeUnmount } from "vue";
import { useGameStore } from "@/store/game.store";
import CardItem from "@/components/game/CardItem.vue";

const gameStore = useGameStore();
const containerRef = ref<HTMLElement | null>(null);

// 1. 收集卡牌 DOM
const cardRefs = new Map<string, HTMLElement>();
const setCardRef = (el: any, id: string) => {
  if (el) cardRefs.set(id, el as HTMLElement);
  else cardRefs.delete(id);
};

// 2. 选框状态
const selectionBox = reactive({
  startX: 0,
  startY: 0,
  currentX: 0,
  currentY: 0,
  visible: false,
  isDragging: false,
});

// 选框样式 (Fixed 定位)
const selectionBoxStyle = computed(() => {
  const left = Math.min(selectionBox.startX, selectionBox.currentX);
  const top = Math.min(selectionBox.startY, selectionBox.currentY);
  const width = Math.abs(selectionBox.currentX - selectionBox.startX);
  const height = Math.abs(selectionBox.currentY - selectionBox.startY);

  return {
    position: "fixed",
    left: `${left}px`,
    top: `${top}px`,
    width: `${width}px`,
    height: `${height}px`,
    backgroundColor: "rgba(0, 123, 255, 0.3)",
    border: "1px solid rgba(0, 123, 255, 0.8)",
    zIndex: 9999,
    pointerEvents: "none", // 关键：鼠标穿透
  } as const;
});

// 临时存储初始状态
let initialSelectedIds: string[] = [];

// 3. 鼠标交互
const handleMouseDown = (e: MouseEvent) => {
  if (e.button !== 0) return; // 只响应左键
  e.preventDefault(); // 关键：防止选中文本

  selectionBox.startX = e.clientX;
  selectionBox.startY = e.clientY;
  selectionBox.currentX = e.clientX;
  selectionBox.currentY = e.clientY;
  selectionBox.isDragging = false;
  selectionBox.visible = false;

  // 记录按下时的选中状态
  initialSelectedIds = [...gameStore.selectedIds];

  window.addEventListener("mousemove", handleMouseMove);
  window.addEventListener("mouseup", handleMouseUp);
};

const handleMouseMove = (e: MouseEvent) => {
  selectionBox.currentX = e.clientX;
  selectionBox.currentY = e.clientY;

  // 计算移动距离
  const dist = Math.hypot(e.clientX - selectionBox.startX, e.clientY - selectionBox.startY);

  if (dist > 5) {
    if (!selectionBox.isDragging) {
      selectionBox.isDragging = true;
      selectionBox.visible = true;

      // 如果没按 Ctrl，拖拽开始时清空之前的选择
      if (!e.ctrlKey && !e.metaKey) {
        initialSelectedIds = [];
        gameStore.clearSelection();
      }
    }
    updateSelection();
  }
};

const handleMouseUp = (e: MouseEvent) => {
  window.removeEventListener("mousemove", handleMouseMove);
  window.removeEventListener("mouseup", handleMouseUp);

  if (selectionBox.isDragging) {
    // 拖拽结束
    selectionBox.visible = false;
    selectionBox.isDragging = false;
  } else {
    // 点击处理
    handleClick(e);
  }
};

// 碰撞检测
const updateSelection = () => {
  const boxLeft = Math.min(selectionBox.startX, selectionBox.currentX);
  const boxRight = Math.max(selectionBox.startX, selectionBox.currentX);
  const boxTop = Math.min(selectionBox.startY, selectionBox.currentY);
  const boxBottom = Math.max(selectionBox.startY, selectionBox.currentY);

  const newSelection = new Set(initialSelectedIds);

  cardRefs.forEach((el, id) => {
    const rect = el.getBoundingClientRect();
    const isIntersecting = !(
        rect.right < boxLeft ||
        rect.left > boxRight ||
        rect.bottom < boxTop ||
        rect.top > boxBottom
    );

    if (isIntersecting) {
      newSelection.add(id);
    }
  });

  gameStore.setSelectedIds(Array.from(newSelection));
};

const handleClick = (e: MouseEvent) => {
  // 查找点击的 slot
  const el = document.elementFromPoint(e.clientX, e.clientY);
  const slot = el?.closest(".slot") as HTMLElement;

  if (slot && slot.dataset.cardId) {
    const cardId = slot.dataset.cardId;
    const index = Number(slot.dataset.cardIndex);
    gameStore.toggleSelect(cardId, index, e);
  } else {
    // 点击空白处清空
    if (!e.ctrlKey && !e.metaKey) {
      gameStore.clearSelection();
    }
  }
};

onBeforeUnmount(() => {
  window.removeEventListener("mousemove", handleMouseMove);
  window.removeEventListener("mouseup", handleMouseUp);
});

// 扇形布局算法
function slotStyle(index: number, total: number) {
  const n = Math.max(total, 1);
  const mid = (n - 1) / 2;
  const step = n <= 13 ? 44 : n <= 20 ? 34 : 26;
  const maxDeg = 13;
  const deg = ((index - mid) / mid) * maxDeg || 0;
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
  padding: 0 12px;
  /* 双重保险防止文字选中 */
  user-select: none;
  -webkit-user-select: none;
  cursor: default;
  /* 确保占满宽度以便点击空白 */
  min-width: 100%;
}
.slot {
  position: absolute;
  bottom: 0;
  cursor: pointer;
  transform-origin: bottom center;
}
</style>