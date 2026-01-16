<template>
  <div class="page">
    <GameTableBoard @hint="onHint" @pass="onPass" @play="onPlay">
      <template #hud>
        <header class="topbar">
          <div class="topbar-left">
            <div class="room-pill">
              <span class="pill-label">房间</span>
              <span class="pill-value">{{ gameStore.roomId }}</span>
            </div>
            <div class="topbar-title">掼蛋牌桌</div>
          </div>
          <div class="topbar-right">
            <el-button class="ghost-btn" size="small" @click="clearSel" :disabled="gameStore.selectedIds.length === 0">
              清空选择
            </el-button>
            <el-button class="ghost-btn" size="small" @click="manualArrange" :disabled="gameStore.selectedIds.length === 0">
              理牌
            </el-button>
            <el-button
              class="ghost-btn"
              size="small"
              @click="restoreArrange"
              :disabled="gameStore.manualTailIds.length === 0 && gameStore.arrangeMode === 'rank'"
            >
              还原
            </el-button>
            <el-button class="ghost-btn" size="small" @click="toggleArrange">
              {{ gameStore.arrangeMode === "combo" ? "按点数理牌" : "一键理牌" }}
            </el-button>
            <el-button class="ghost-btn" size="small" @click="back">返回大厅</el-button>
          </div>
        </header>
      </template>
 <template #seats>
    <div class="seats">
      <div class="seat seat-top">
        <div class="avatar" :class="{ active: isCurrentTurn('top') }">{{ avatarText("top") }}</div>
        <div class="nickname">{{ seatName("top") }}</div>
        <div class="ready">{{ seatReadyText("top") }}</div>
      </div>

      <div class="seat seat-left">
        <div class="avatar" :class="{ active: isCurrentTurn('left') }">{{ avatarText("left") }}</div>
        <div class="nickname">{{ seatName("left") }}</div>
        <div class="ready">{{ seatReadyText("left") }}</div>
      </div>

      <div class="seat seat-right">
        <div class="avatar" :class="{ active: isCurrentTurn('right') }">{{ avatarText("right") }}</div>
        <div class="nickname">{{ seatName("right") }}</div>
        <div class="ready">{{ seatReadyText("right") }}</div>
      </div>

      <!-- ✅ 自己：左下（网游常见位置），并会高于手牌区显示 -->
      <div class="seat seat-bottom">
        <div class="avatar me" :class="{ active: isCurrentTurn('bottom') }">{{ avatarText("bottom") }}</div>
        <div class="nickname">{{ seatName("bottom") }}</div>
        <div class="ready">{{ seatReadyText("bottom") }}</div>
      </div>
    </div>
  </template>

      <div class="stage">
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
          <EffectOverlay ref="effectOverlayRef" />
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

import { onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { ElMessage } from "element-plus";
import GameTableBoard from "@/components/game/GameTableBoard.vue";
import CardItem from "@/components/game/CardItem.vue";
// 引入竖向堆叠组件
import HandCardsStack from "@/components/game/HandCardsStack.vue";
import { useGameStore } from "@/store/game.store";
import { useMatchmaking } from "@/composables/useMatchmaking";
import { playGameSound } from "@/utils/sound";
import { useLobbyStore } from "@/store/lobby.store";
import { isWsMockEnabled } from "@/utils/mock";
import EffectOverlay, { type EffectPayload } from "@/components/game/EffectOverlay.vue";
import { detectCombo } from "@/utils/comboDetect";
import { wsClient } from "@/ws";
import { C2S } from "@/ws/events";
import { useUserStore } from "@/store/user.store";
import { computed } from "vue";

const route = useRoute();
const router = useRouter();
const gameStore = useGameStore();
const { joinRoom, playCards, getTurn } = useMatchmaking();

const lobbyStore = useLobbyStore();
const userStore = useUserStore();
const effectOverlayRef = ref<InstanceType<typeof EffectOverlay> | null>(null);
const seats: Array<"bottom" | "left" | "top" | "right"> = ["bottom", "left", "top", "right"];
const mySeatIndex = computed(() => {
  if (gameStore.mySeatIndex !== null && gameStore.mySeatIndex !== undefined) return gameStore.mySeatIndex;
  const uid = userStore.user.username || userStore.token || "";
  const idx = seats.findIndex((s) => gameStore.seatMap?.[s] === uid);
  return idx >= 0 ? idx : null;
}); // 优先使用后端返回的座位号，匹配不到则留空

onMounted(async () => {
  const roomId = (route.params.roomId as string) || "";
  console.log('[GameBoard] onMounted, roomId:', roomId);
  console.log('[GameBoard] gameStore.roomId:', gameStore.roomId);
  console.log('[GameBoard] gameStore.players:', gameStore.players);
  
  const alreadyInRoom = gameStore.roomId === roomId && gameStore.players.length > 0;
  const alreadySentJoin = lobbyStore.lastJoinRoomId === roomId;
  console.log('[GameBoard] alreadyInRoom:', alreadyInRoom, 'alreadySentJoin:', alreadySentJoin);
  
  if (!alreadyInRoom) gameStore.enterRoom(roomId);

  // mock 匹配进入房间时，不需要再发 join_room（避免 mock 房间已满触发错误）
  const fromMockMatch = isWsMockEnabled() && lobbyStore.status === "matched" && lobbyStore.roomId === roomId;
  if (!fromMockMatch && !alreadyInRoom && !alreadySentJoin) {
    console.log('[GameBoard] 发送 joinRoom 请求');
    joinRoom(roomId);
  }

  // 只有在 mock 模式下才初始化本地手牌（后端模式由后端发牌）
  if (isWsMockEnabled()) gameStore.initMockHand();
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
  return p?.name || "等待加入";
}

function avatarText(seat: "top" | "left" | "right" | "bottom") {
  const name = seatName(seat);
  // 常见做法：取昵称首字/首字符（后续可替换为图片）
  const t = (name || "").trim();
  if (!t || t.startsWith("等待")) return "?";
  return t.slice(0, 1);
}
function seatIdx(seat: "bottom" | "left" | "top" | "right") {
  return seats.indexOf(seat);
}
function isCurrentTurn(seat: "bottom" | "left" | "top" | "right") {
  const idx = seatIdx(seat);
  return idx >= 0 && gameStore.currentPlayer !== null && gameStore.currentPlayer === idx;
}

function seatReadyText(seat: "top" | "left" | "right" | "bottom") {
  const p = gameStore.seatToPlayer(seat) as any;
  if (!p?.id) return "";
  return p.ready === false ? "未准备" : "准备中";
}

function onHint() {
  playGameSound("hint");
  ElMessage.info("提示（占位）");
}
function onPass() {
  playGameSound("pass");
  playCards(gameStore.roomId, []);
}
function onPlay() {
  const played = gameStore.selectedCards;
  if (played.length === 0) {
    playGameSound("error");
    ElMessage.warning("请先选择要出的牌");
    return;
  }
  if (
    gameStore.currentPlayer !== null &&
    mySeatIndex.value !== null &&
    gameStore.currentPlayer !== mySeatIndex.value
  ) {
    playGameSound("error");
    ElMessage.warning("还没轮到你出牌");
    return;
  }
  playCards(gameStore.roomId, played);
  gameStore.clearSelection();
  playGameSound("play");
}

function toEffectPayload(): EffectPayload | null {
  const cards = gameStore.lastPlayedCards;
  if (!cards.length) return null;
  const combo = detectCombo(cards, gameStore.levelRank);
  const map: Record<string, EffectPayload["typeKey"]> = {
    straight: "straight",
    straight_flush: "straight_flush",
    bomb: "bomb",
    joker_bomb: "joker_bomb",
    triplet_seq: "steel",
  };
  const typeKey = map[combo.key] ?? "other";
  const nameMap: Record<EffectPayload["typeKey"], string> = {
    straight: "顺子",
    straight_flush: "同花顺",
    bomb: "炸弹",
    joker_bomb: "王炸",
    steel: "钢板",
    other: combo.label || "出牌",
  };
  return {
    typeKey,
    typeName: nameMap[typeKey] || combo.label || "出牌",
    fromSeat: "bottom",
  };
}

watch(
  () => gameStore.lastPlayedCards,
  () => {
    const payload = toEffectPayload();
    if (!payload) return;
    effectOverlayRef.value?.play(payload);
  },
  { deep: true }
);

watch(
  () => gameStore.gameStarted,
  (started) => {
    if (started) {
      setTimeout(() => {
        effectOverlayRef.value?.play({ typeKey: "other", typeName: "游戏开始", fromSeat: "bottom" });
      }, 200);
    }
  }
);
</script>

<style scoped>
@import url("https://fonts.googleapis.com/css2?family=Bungee:wght@400&family=Noto+Sans+SC:wght@500;700&display=swap");

.page {
  height: 100%;
  width: 100%;
  color: rgba(255,255,255,0.92);
  font-family: "Noto Sans SC", "Microsoft YaHei", sans-serif;
}

.topbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: min(1200px, 100%);
  margin: 8px auto 0;
  padding: 12px 18px;
  gap: 14px;
  border-radius: 16px;
  background: linear-gradient(120deg, rgba(12,20,30,0.90), rgba(18,30,42,0.82));
  border: 1px solid rgba(255,255,255,0.12);
  color: rgba(245,247,250,0.95);
  box-shadow: 0 14px 32px rgba(0,0,0,0.32), inset 0 1px 0 rgba(255,255,255,0.08);
  backdrop-filter: blur(12px);
}
.topbar-left {
  display: flex;
  align-items: center;
  gap: 12px;
}
.topbar-right {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
}
.topbar-title {
  font-family: "Bungee", "Noto Sans SC", sans-serif;
  font-size: 18px;
  letter-spacing: 2px;
  color: #fefefe;
  text-shadow: 0 2px 8px rgba(0,0,0,0.35);
}
.room-pill {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-radius: 12px;
  background: rgba(255,255,255,0.08);
  border: 1px solid rgba(255,255,255,0.16);
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.12);
}
.pill-label {
  font-size: 12px;
  letter-spacing: 1px;
  color: rgba(255,255,255,0.7);
  text-transform: uppercase;
  font-family: "Bungee", "Noto Sans SC", sans-serif;
}
.pill-value {
  font-size: 15px;
  font-weight: 800;
  letter-spacing: 0.6px;
  color: #f5f8ff;
  font-family: "Bungee", "Noto Sans SC", sans-serif;
}

:deep(.el-button.ghost-btn) {
  border: 1px solid rgba(255,255,255,0.18);
  background: rgba(255,255,255,0.08);
  color: #f7fbff;
  font-weight: 700;
  letter-spacing: 0.6px;
  font-family: "Noto Sans SC", "Bungee", sans-serif;
  padding: 8px 14px;
}
:deep(.el-button.ghost-btn:hover) {
  background: rgba(255,255,255,0.16);
  box-shadow: 0 8px 18px rgba(0,0,0,0.25);
}
:deep(.el-button.ghost-btn:active) {
  filter: brightness(0.95);
}
:deep(.el-button.ghost-btn.is-disabled) {
  opacity: 0.55;
  box-shadow: none;
}

.stage {
  position: relative;
  width: 100%;
  height: 100%;

  /* 给座位定位用的安全边距（适配全屏桌面 + 顶部 HUD + 底部手牌区） */
  --seat-side: clamp(14px, 2vw, 28px);
  --seat-top: clamp(86px, 10vh, 120px);       /* 避开顶部 topbar */
}

/* 网游头像牌位：小、轻、可扩展（后续可放头像图片、段位、状态等） */
/* 只负责定位座位（seat-layer 已经 pointer-events:none） */
.seats {
  position: relative;
  width: 100%;
  height: 100%;

  --pad: clamp(14px, 2vw, 24px);
  --top-safe: clamp(76px, 9vh, 120px);         /* 避开顶部 HUD */
  --bottom-safe: clamp(220px, 26vh, 340px);    /* ✅ 关键：抬高自己头像，避开手牌区 */
}

.seat {
  position: absolute;
  display: flex;
  align-items: center;
  gap: 10px;

  padding: 8px 12px;
  border-radius: 999px;
  background: rgba(0,0,0,0.22);
  border: 1px solid rgba(255,255,255,0.14);
  box-shadow: 0 10px 24px rgba(0,0,0,0.28), inset 0 1px 0 rgba(255,255,255,0.10);

  backdrop-filter: blur(10px);
}

.avatar {
  width: 52px;
  height: 52px;
  border-radius: 999px;
  display: grid;
  place-items: center;
  font-weight: 900;
  font-size: 18px;
  color: rgba(255,255,255,0.92);

  background:
    radial-gradient(18px 18px at 35% 30%, rgba(255,255,255,0.20), rgba(255,255,255,0) 60%),
    linear-gradient(180deg, rgba(120,200,255,0.22), rgba(0,0,0,0.10));
  border: 1px solid rgba(255,255,255,0.18);
  box-shadow: 0 10px 22px rgba(0,0,0,0.26), inset 0 1px 0 rgba(255,255,255,0.12);
}
.avatar.active {
  border: 2px solid #f6c65b;
  box-shadow:
    0 0 18px rgba(246,198,91,0.65),
    0 10px 22px rgba(0,0,0,0.26),
    inset 0 1px 0 rgba(255,255,255,0.18);
}

.avatar.me {
  background:
    radial-gradient(18px 18px at 35% 30%, rgba(255,255,255,0.22), rgba(255,255,255,0) 60%),
    linear-gradient(180deg, rgba(255,210,120,0.28), rgba(0,0,0,0.10));
}

.nickname {
  max-width: 140px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-weight: 800;
  font-size: 14px;
  color: rgba(255,255,255,0.92);
}
.ready {
  font-size: 12px;
  color: rgba(255,255,255,0.78);
}

/* 上下左右定位 */
.seat-top {
  left: 50%;
  top: var(--top-safe);
  transform: translateX(-50%);
  flex-direction: column;
  gap: 6px;
  padding: 10px 14px;
  border-radius: 16px;
  text-align: center;
}

.seat-left {
  left: var(--pad);
  top: 50%;
  transform: translateY(-50%);
}

.seat-right {
  right: var(--pad);
  top: 50%;
  transform: translateY(-50%);
  flex-direction: row-reverse;
}

.seat-bottom {
  left: var(--my-seat-left, clamp(120px, 24vw, 320px));
  bottom: var(--my-seat-bottom, clamp(200px, 24vh, 280px));
}

.center {
  position: absolute;
  left: 50%;
  top: 40%;
  transform: translate(-50%, -50%);
  width: min(620px, 92%);
  min-height: 160px;
   border-radius: 16px;

  /* 去除白色边框 */
  background: rgba(0,0,0,0.16);
  border: none;
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,0.08),
    0 18px 40px rgba(0,0,0,0.28);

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

  /* 去除白色边框 */
  background: rgba(0,0,0,0.18);
  border: none;
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,0.08),
    0 16px 34px rgba(0,0,0,0.30);
}
</style>
