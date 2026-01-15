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
            <el-button size="small" @click="manualArrange" :disabled="gameStore.selectedIds.length === 0">
             理牌
             </el-button>

<el-button size="small" @click="restoreArrange" :disabled="gameStore.manualTailIds.length === 0 && gameStore.arrangeMode === 'rank'">
  还原
</el-button>

            <el-button size="small" @click="toggleArrange">
              {{ gameStore.arrangeMode === "combo" ? "按点数理牌" : "一键理牌" }}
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
          <div class="played">
            <div class="played-title">{{ gameStore.lastPlayedLabel || "当前出牌" }}</div>
            <div v-if="gameStore.lastPlayedCards.length" class="played-cards">
              <CardItem
                v-for="c in gameStore.lastPlayedCards"
                :key="c.id"
                :card="c"
                :selected="false"
                :level="c.rank === gameStore.levelRank"
              />
            </div>
            <div v-else class="played-empty">暂无出牌</div>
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
function manualArrange() {
  gameStore.manualArrangeSelectedToEnd();
}

function restoreArrange() {
  gameStore.restoreArrange();
}

import { onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import { ElMessage } from "element-plus";
import GameTableBoard from "@/components/game/GameTableBoard.vue";
import CardItem from "@/components/game/CardItem.vue";
// 引入竖向堆叠组件
import HandCardsStack from "@/components/game/HandCardsStack.vue";
import { useGameStore } from "@/store/game.store";
import { useMatchmaking } from "@/composables/useMatchmaking";
import { playGameSound } from "@/utils/sound";

const route = useRoute();
const router = useRouter();
const gameStore = useGameStore();
const { joinRoom, playCards } = useMatchmaking();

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

function toggleArrange() {
  gameStore.toggleArrangeMode();
}

function seatName(seat: "top" | "left" | "right" | "bottom") {
  const p = gameStore.seatToPlayer(seat);
  return p?.name || "等待加入…";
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
  const played = gameStore.playSelected();
  if (played.length === 0) {
    playGameSound("error");
    ElMessage.warning("请先选择要出的牌");
    return;
  }
  playCards(gameStore.roomId, played);
  playGameSound("play");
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
.played {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: center;
  color: rgba(255,255,255,0.92);
}
.played-title {
  font-weight: 700;
  letter-spacing: 1px;
}
.played-cards {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
}
.played-empty {
  font-size: 13px;
  opacity: 0.85;
}

.handbar {
  padding: 10px 12px;
  border-radius: 16px;
  background: rgba(255,255,255,0.16);
  border: 1px solid rgba(255,255,255,0.18);
  backdrop-filter: blur(10px);
}
</style>
