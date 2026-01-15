<template>
  <div
      class="hand-stack"
      ref="containerRef"
      @mousedown="handleMouseDown"
  >
    <div
        v-for="(col, colIdx) in gameStore.arrangedHand.columns"
        :key="col.key"
        class="col"
        :style="colStyle(colIdx)"
    >
      <div class="pile">
        <div
            v-for="(c, i) in col.cards"
            :key="c.id"
            class="cell"
            :style="cellStyle(i, col.cards.length)"
            :ref="(el) => setCardRef(el, c.id)"
            :data-card-id="c.id"
            :data-card-index="gameStore.arrangedHand.indexMap[c.id]"
        >
          <CardItem
              :card="c"
              :selected="gameStore.selectedSet.has(c.id)"
              :level="c.rank === gameStore.levelRank"
              :style="{ pointerEvents: 'none' }"
          />
        </div>
      </div>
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

// --- 1. 卡牌 DOM 引用收集 ---
const cardRefs = new Map<string, HTMLElement>();
const setCardRef = (el: any, id: string) => {
  if (el) cardRefs.set(id, el as HTMLElement);
  else cardRefs.delete(id);
};

// --- 2. 选框状态管理 ---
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
    pointerEvents: "none", // 关键：让鼠标穿透选框
  } as const;
});

let initialSelectedIds: string[] = [];

// --- 3. 鼠标交互逻辑 ---
const handleMouseDown = (e: MouseEvent) => {
  // 只响应左键
  if (e.button !== 0) return;

  // 【双重保险 Step 1】阻止浏览器默认行为（文本选择、原生拖拽）
  e.preventDefault();

  selectionBox.startX = e.clientX;
  selectionBox.startY = e.clientY;
  selectionBox.currentX = e.clientX;
  selectionBox.currentY = e.clientY;
  selectionBox.isDragging = false;
  selectionBox.visible = false;

  initialSelectedIds = [...gameStore.selectedIds];

  window.addEventListener("mousemove", handleMouseMove);
  window.addEventListener("mouseup", handleMouseUp);
};

const handleMouseMove = (e: MouseEvent) => {
  // 【双重保险 Step 1.5】拖拽过程中也阻止默认行为
  e.preventDefault();

  selectionBox.currentX = e.clientX;
  selectionBox.currentY = e.clientY;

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
    selectionBox.visible = false;
    selectionBox.isDragging = false;
  } else {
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
  const el = document.elementFromPoint(e.clientX, e.clientY);
  const cell = el?.closest(".cell") as HTMLElement;

  if (cell && cell.dataset.cardId) {
    const cardId = cell.dataset.cardId;
    const index = Number(cell.dataset.cardIndex ?? 0);
    gameStore.toggleSelect(cardId, index, e);
  } else {
    if (!e.ctrlKey && !e.metaKey) {
      gameStore.clearSelection();
    }
  }
};

onBeforeUnmount(() => {
  window.removeEventListener("mousemove", handleMouseMove);
  window.removeEventListener("mouseup", handleMouseUp);
});

// --- 布局算法 ---
function colStyle(colIdx: number) {
  const step = 86;
  return { left: `${colIdx * step}px` };
}

function cellStyle(i: number, total: number) {
  const stackStep = 22;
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
  cursor: default;
  min-width: 100%;

  /* 【双重保险 Step 2】CSS 强制禁止选中 */
  /* 应用到容器及其所有子元素 */
  user-select: none;
  -webkit-user-select: none; /* Safari / Chrome */
  -moz-user-select: none;    /* Firefox */
  -ms-user-select: none;     /* IE / Edge */
}

/* 确保所有子容器也继承或强制防选中 */
.col, .pile, .cell {
  user-select: none;
  -webkit-user-select: none;
}

.col {
  position: absolute;
  bottom: 0;
  width: 72px;
}

.pile {
  position: relative;
  height: 160px;
}

.cell {
  position: absolute;
  left: 0;
  width: 100%;
  cursor: pointer;
}
</style>
