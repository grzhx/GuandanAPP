<template>
  <div class="board">
    <div class="topbar">
      <el-tag type="info">roomId: {{ gameStore.roomId }}</el-tag>
      <div class="topbar-right">
        <el-button size="small" @click="clearSel" :disabled="gameStore.selectedIds.length === 0">清空选择</el-button>
        <el-button size="small" @click="back">返回大厅</el-button>
      </div>
    </div>

    <div class="table">
      <div class="seat top"><div class="name">{{ seatName("top") }}</div></div>
      <div class="seat left"><div class="name">{{ seatName("left") }}</div></div>
      <div class="seat right"><div class="name">{{ seatName("right") }}</div></div>
      <div class="seat bottom"><div class="name">{{ seatName("bottom") }}</div></div>

      <div class="center">
        <div class="hint">
          <div>对局桌面占位</div>
          <div style="margin-top:8px; opacity:.85">
            已选 {{ gameStore.selectedIds.length }} 张：
            <el-tag
              v-for="c in gameStore.selectedCards"
              :key="c.id"
              style="margin:4px 6px 0 0"
            >
              {{ c.rank }}{{ suitText(c.suit) }}
            </el-tag>
          </div>
        </div>
      </div>
    </div>

    <div class="handbar">
      <HandCards
        :cards="gameStore.handCards"
        :selected-ids="gameStore.selectedIds"
        @toggle="onToggle"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useGameStore } from "@/store/game.store";
import { useMatchmaking } from "@/composables/useMatchmaking";
import HandCards from "@/components/game/HandCards.vue";
import type { Suit } from "@/store/game.store";

const route = useRoute();
const router = useRouter();
const gameStore = useGameStore();
const { joinRoom } = useMatchmaking();

onMounted(() => {
  const roomId = (route.params.roomId as string) || "";
  gameStore.enterRoom(roomId);

  // Mock/真实都走 join_room：后续后端可下发 ROOM_STATE
  joinRoom(roomId);

  // ✅ 当前阶段：后端未下发手牌，先静态展示
  gameStore.initMockHand();
});

function back() {
  router.replace("/lobby");
}

function clearSel() {
  gameStore.clearSelection();
}

function onToggle(payload: { id: string; index: number; ev: MouseEvent }) {
  gameStore.toggleSelect(payload.id, payload.index, payload.ev);
}

function seatName(seat: "top" | "left" | "right" | "bottom") {
  const p = gameStore.seatToPlayer(seat);
  return p?.name || "等待加入…";
}

function suitText(suit: Suit) {
  if (suit === "S") return "♠";
  if (suit === "H") return "♥";
  if (suit === "D") return "♦";
  if (suit === "C") return "♣";
  return "🃏";
}
</script>

<style scoped>
.board {
  height: 100%;
  padding: 16px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
}

.topbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}
.topbar-right {
  display: flex;
  gap: 8px;
  align-items: center;
}

.table {
  position: relative;
  flex: 1;
  border-radius: 16px;
  background: #0b6b3a10;
  border: 1px solid #00000010;
  overflow: hidden;
}

.center {
  position: absolute;
  left: 50%;
  top: 46%;
  transform: translate(-50%, -50%);
  width: 560px;
  min-height: 220px;
  border-radius: 16px;
  border: 1px dashed #00000030;
  display: grid;
  place-items: center;
  background: #ffffff80;
  padding: 12px;
}
.hint {
  opacity: 0.9;
  text-align: center;
}

.seat {
  position: absolute;
  width: 220px;
  height: 70px;
  border-radius: 12px;
  background: #ffffffb0;
  border: 1px solid #00000010;
  display: grid;
  place-items: center;
}
.seat .name {
  font-weight: 600;
}
.top { left: 50%; top: 16px; transform: translateX(-50%); }
.bottom { left: 50%; bottom: 92px; transform: translateX(-50%); }
.left { left: 16px; top: 50%; transform: translateY(-50%); }
.right { right: 16px; top: 50%; transform: translateY(-50%); }

/* 手牌区域固定在底部 */
.handbar {
  margin-top: 10px;
  padding: 8px 10px;
  border-radius: 14px;
  border: 1px solid #00000010;
  background: #ffffffd8;
}
</style>
