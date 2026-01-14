<template>
  <div class="page">
    <GameTableBoard @hint="onHint" @pass="onPass" @play="onPlay">
      <template #hud>
        <div class="topbar">
          <el-tag type="info">roomId: {{ gameStore.roomId }}</el-tag>
          <div class="right">
            <el-button size="small" @click="clearSel" :disabled="gameStore.selectedIds.length === 0">
              清空选择
            </el-button>
            <el-button size="small" @click="back">返回大厅</el-button>
          </div>
        </div>
      </template>

      <div class="stage">
        <div class="seat top"><div class="name">{{ seatName("top") }}</div></div>
        <div class="seat left"><div class="name">{{ seatName("left") }}</div></div>
        <div class="seat right"><div class="name">{{ seatName("right") }}</div></div>
        <div class="seat bottom"><div class="name">{{ seatName("bottom") }}</div></div>

        <div class="center">
          <div class="hint">
            <div class="selected">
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

      <template #hand>
        <div class="handbar">
          <HandCardsStack />
        </div>
      </template>
    </GameTableBoard>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import { ElMessage } from "element-plus";
import GameTableBoard from "@/components/game/GameTableBoard.vue";
// 引入竖向堆叠组件
import HandCardsStack from "@/components/game/HandCardsStack.vue";
import { useGameStore } from "@/store/game.store";
import { useMatchmaking } from "@/composables/useMatchmaking";
import type { Suit } from "@/store/game.store";
import { playGameSound } from "@/utils/sound";

const route = useRoute();
const router = useRouter();
const gameStore = useGameStore();
const { joinRoom } = useMatchmaking();

onMounted(() => {
  const roomId = (route.params.roomId as string) || "";
  gameStore.enterRoom(roomId);
  joinRoom(roomId);

  // 初始化手牌
  gameStore.initMockHand();
});

function back() {
  router.replace("/lobby");
}

function clearSel() {
  gameStore.clearSelection();
  playGameSound("select");
}

function seatName(seat: "top" | "left" | "right" | "bottom") {
  const p = gameStore.seatToPlayer(seat);
  return p?.name || "等待加入…";
}

function suitText(suit: Suit) {
  const map: Record<string, string> = { S: "♠", H: "♥", D: "♦", C: "♣" };
  return map[suit] || "🃏";
}

function onHint() {
  playGameSound("hint");
  ElMessage.info("提示（占位）");
}
function onPass() {
  playGameSound("pass");
  ElMessage.info("不要（占位）");
}
function onPlay() {
  playGameSound("play");
  ElMessage.success("出牌（占位）");
}
</script>

<style scoped>
.page {
  height: 100%;
  width: 100%;
}

.topbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 12px;
  border-radius: 14px;
  background: rgba(255,255,255,0.14);
  border: 1px solid rgba(255,255,255,0.14);
  color: rgba(255,255,255,0.92);
  backdrop-filter: blur(10px);
}
.right {
  display: flex;
  gap: 8px;
  align-items: center;
}

.stage {
  position: relative;
  width: 100%;
  height: 100%;
}

.seat {
  position: absolute;
  width: 220px;
  height: 70px;
  border-radius: 14px;
  background: rgba(255,255,255,0.18);
  border: 1px solid rgba(255,255,255,0.18);
  display: grid;
  place-items: center;
  backdrop-filter: blur(10px);
}
.seat .name {
  font-weight: 800;
  letter-spacing: 1px;
  color: rgba(255,255,255,0.92);
}
.top { left: 50%; top: 18px; transform: translateX(-50%); }
.bottom { left: 50%; bottom: 170px; transform: translateX(-50%); }
.left { left: 18px; top: 50%; transform: translateY(-50%); }
.right { right: 18px; top: 50%; transform: translateY(-50%); }

.center {
  position: absolute;
  left: 50%;
  top: 40%;
  transform: translate(-50%, -50%);
  width: min(620px, 92%);
  min-height: 160px;
  border-radius: 16px;
  background: rgba(255,255,255,0.10);
  border: 1px dashed rgba(255,255,255,0.22);
  display: grid;
  place-items: center;
  padding: 12px;
  text-align: center;
  backdrop-filter: blur(10px);
}
.hint {
  color: rgba(255,255,255,0.92);
  font-weight: 700;
}
.selected {
  margin-top: 10px;
  opacity: 0.95;
}

.handbar {
  padding: 10px 12px;
  border-radius: 16px;
  background: rgba(255,255,255,0.16);
  border: 1px solid rgba(255,255,255,0.18);
  backdrop-filter: blur(10px);
}
</style>