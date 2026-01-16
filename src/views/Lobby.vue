<template>
  <div class="lobby-page">
    <div class="bg" :style="{ backgroundImage: `url(${bgUrl})` }"></div>
    <div class="overlay"></div>

    <div class="content">
      <header class="topbar">
        <div class="brand">
          <div class="title">掼蛋大厅</div>
          <div class="subtitle">匹配 · 创建房间 · 邀好友开黑</div>
        </div>
        <div class="status">
          <el-tag :type="lobbyStore.wsConnected ? 'success' : 'info'">
            WS：{{ lobbyStore.wsConnected ? "已连接" : "未连接" }}
          </el-tag>
          <el-button class="ghost" size="small" @click="logout">退出</el-button>
        </div>
      </header>

      <div class="grid">
        <!-- 左：玩家信息卡 -->
        <el-card class="panel profile-panel" shadow="never">
          <div class="panel-title">玩家信息</div>
          <div class="profile-header">
            <div class="avatar-frame">
              <img
                v-if="avatarInput && !avatarErrored"
                :src="avatarInput"
                alt="avatar"
                @error="avatarErrored = true"
              />
              <img
                v-else-if="userStore.user.avatar && !avatarErrored"
                :src="userStore.user.avatar"
                alt="avatar"
                @error="avatarErrored = true"
              />
              <div v-else class="avatar-fallback">头像</div>
            </div>
            <div class="profile-meta">
              <div class="name-row">
                <div class="nickname">{{ displayName }}</div>
                <div class="id-text" v-if="userStore.user.username">ID：{{ userStore.user.username }}</div>
              </div>
            </div>
          </div>

          <div class="profile-form">
            <div class="field">
              <div class="label">昵称</div>
              <el-input
                v-model="nicknameInput"
                placeholder="可选，最多 12 字"
                maxlength="12"
                show-word-limit
              />
            </div>
            <div class="field">
              <div class="label">头像 URL</div>
              <el-input
                v-model="avatarInput"
                placeholder="可选，支持 public/ 或在线地址"
                clearable
                @input="avatarErrored = false"
              />
            </div>
            <div class="field actions">
              <el-button type="primary" size="small" @click="saveProfile">保存形象</el-button>
              <el-button size="small" @click="resetProfile">清空</el-button>
              <div class="hint">不设置也能直接匹配；默认展示用户名</div>
            </div>
          </div>
        </el-card>

        <!-- 中：主要玩法入口 -->
        <el-card class="panel main-panel" shadow="never">
          <div class="panel-title">主要玩法</div>

          <div class="quick-row">
            <div>
              <div class="cta-title">快速开始</div>
              <div class="cta-desc">默认四人多局，一键开局</div>
            </div>
            <el-button
              class="cta-btn"
              type="primary"
              :disabled="lobbyStore.status === 'matching'"
              @click="onQuickStart"
            >
              快速开始
            </el-button>
          </div>

          <div class="status-banner" :class="lobbyStore.status">
            <div class="status-text">
              <template v-if="lobbyStore.status === 'matching'">
                <span class="badge warn">●</span>
                <span>匹配中... {{ matchElapsed }}s（{{ lobbyStore.progress }}/{{ lobbyStore.total || lobbyStore.matchCount }}）可取消</span>
              </template>
              <template v-else-if="lobbyStore.status === 'matched'">
                <span class="badge success">●</span>
                <span>匹配成功，房间 {{ lobbyStore.roomId || matchedRoomId || "待分配" }}</span>
              </template>
              <template v-else>
                <span class="badge info">●</span>
                <span>空闲，点击开始匹配</span>
              </template>
            </div>
            <el-button
              v-if="lobbyStore.status === 'matching'"
              class="cta-btn ghost"
              size="small"
              @click="onCancel"
            >
              取消匹配
            </el-button>
          </div>

          <el-divider />

          <div class="tab-block">
            <el-tabs v-model="tab">
              <el-tab-pane label="创建房间" name="create">
                <div class="section">
                  <div class="label">模式</div>
                  <el-radio-group v-model="createType">
                    <el-radio-button label="MULTIPLE">多局</el-radio-button>
                    <el-radio-button label="SINGLE">单局</el-radio-button>
                  </el-radio-group>
                </div>

                <div class="section" v-if="createType === 'SINGLE'">
                  <div class="label">级牌</div>
                  <el-input-number v-model="createLevel" :min="2" :max="14" />
                  <div class="hint">2-14（可按后端规则调整）</div>
                </div>

                <div class="section">
                  <el-button type="primary" :loading="creating" @click="onCreateRoom">
                    创建并进入
                  </el-button>
                </div>

                <div v-if="lobbyStore.createdToken" class="token-box">
                  <div class="token-title">房间 Token</div>
                  <div class="token-row">
                    <el-input :model-value="lobbyStore.createdToken" readonly />
                    <el-button @click="copyToken">复制</el-button>
                  </div>
                </div>
              </el-tab-pane>

              <el-tab-pane label="加入房间" name="join">
                <div class="section">
                  <div class="label">房间号</div>
                  <el-input v-model="joinToken" placeholder="输入房间号/Token" clearable />
                </div>

                <div class="section">
                  <div class="label">模式</div>
                  <el-radio-group v-model="joinType">
                    <el-radio-button label="MULTIPLE">多局</el-radio-button>
                    <el-radio-button label="SINGLE">单局</el-radio-button>
                  </el-radio-group>
                </div>

                <div class="section" v-if="joinType === 'SINGLE'">
                  <div class="label">级牌</div>
                  <el-input-number v-model="joinLevel" :min="2" :max="14" />
                </div>

                <div class="section" v-if="recentJoins.length">
                  <div class="label">最近</div>
                  <div class="pill-group">
                    <button
                      v-for="token in recentJoins"
                      :key="token"
                      type="button"
                      class="pill small"
                      @click="joinToken = token"
                    >
                      {{ token }}
                    </button>
                  </div>
                </div>

                <div class="section">
                  <el-button
                    type="primary"
                    :loading="joining"
                    :disabled="!joinToken.trim()"
                    @click="onJoinRoom"
                  >
                    加入并进入
                  </el-button>
                </div>
              </el-tab-pane>
            </el-tabs>
          </div>
        </el-card>

        <!-- 右：规则 / 公告 -->
        <el-card class="panel info-panel" shadow="never">
          <div class="panel-title">规则 / 公告</div>
          <el-tabs v-model="infoTab" class="info-tabs">
            <el-tab-pane label="规则说明" name="rules">
              <ul class="list">
                <li class="list-item">
                  <div class="list-title">基础规则</div>
                  <div class="list-desc">{{ rules.basic }}</div>
                </li>
                <li class="list-item">
                  <div class="list-title">出牌顺序</div>
                  <div class="list-desc">{{ rules.order }}</div>
                </li>
                <li class="list-item">
                  <div class="list-title">胜利条件</div>
                  <div class="list-desc">{{ rules.win }}</div>
                </li>
              </ul>
            </el-tab-pane>
            <el-tab-pane label="公告" name="news">
              <ul class="list">
                <li v-for="item in notices" :key="item.title" class="list-item">
                  <div class="list-title">{{ item.title }}</div>
                  <div class="list-desc">{{ item.desc }}</div>
                </li>
              </ul>
            </el-tab-pane>
          </el-tabs>
        </el-card>
      </div>

      <el-alert
        v-if="lobbyStore.lastError"
        type="error"
        :closable="false"
        :title="lobbyStore.lastError"
        class="error-banner"
      />

      <el-dialog v-model="matchDialogVisible" title="匹配成功" width="360px" :close-on-click-modal="false">
        <p>房间号：{{ matchedRoomId || lobbyStore.roomId }}</p>
        <p>已匹配成功，确认进入房间吗？</p>
        <template #footer>
          <el-button @click="matchDialogVisible = false">稍后</el-button>
          <el-button type="primary" @click="enterMatchedRoom">进入房间</el-button>
        </template>
      </el-dialog>
    </div>
  </div>
</template>

<script setup lang="ts">
import bgUrl from "@/assets/lobby/bg.jpg?url";
import { watch, onMounted, onUnmounted, ref, computed } from "vue";
import { useRouter } from "vue-router";
import { ElMessage } from "element-plus";
import { useUserStore } from "@/store/user.store";
import { useLobbyStore } from "@/store/lobby.store";
import { useGameStore } from "@/store/game.store";
import { useMatchmaking } from "@/composables/useMatchmaking";
import type { RoomType, MatchCount } from "@/ws/events";

const router = useRouter();
const userStore = useUserStore();
const lobbyStore = useLobbyStore();
const gameStore = useGameStore();
const { startMatch, cancelMatch, ensureConnected, joinRoom } = useMatchmaking();

const tab = ref<"create" | "join">("create");
const infoTab = ref<"rules" | "news">("rules");

const createType = ref<RoomType>("MULTIPLE");
const createLevel = ref(2);
const creating = ref(false);
const pendingCreate = ref(false);

const joinToken = ref("");
const joinType = ref<RoomType>("MULTIPLE");
const joinLevel = ref(2);
const recentJoins = ref<string[]>([]);
const joining = ref(false);
const pendingJoinToken = ref("");

const nicknameInput = ref("");
const avatarInput = ref("");
const avatarErrored = ref(false);

const displayName = computed(() => userStore.displayName);
const matchElapsed = ref(0);
const matchDialogVisible = ref(false);
const matchedRoomId = ref("");

const rules = {
  basic: "使用两副扑克牌，四人对战，炸弹最大，王牌可作主。",
  order: "首局随机先手，之后由上一局赢家先手；跟牌需同牌型且大于当前牌。",
  win: "一方两人先后出完手牌即获胜（对家出完为双上，加倍奖励）。",
};

const notices = [
  { title: "停机维护", desc: "本周三 03:00-04:00 服务器维护" },
  { title: "反外挂提醒", desc: "严禁脚本、作弊器，一经发现永久封禁" },
  { title: "玩法预告", desc: "单局快速房即将上线测试" },
];

const RECENT_JOIN_KEY = "gd.recent-joins";
let matchTimer: number | null = null;

// 进入大厅就连 WS，并预加载本地头像昵称
onMounted(() => {
  userStore.loadFromStorage();
  nicknameInput.value = userStore.user.nickname || "";
  avatarInput.value = userStore.user.avatar || "";
  ensureConnected();
  loadRecentJoins();
});

onUnmounted(() => {
  stopMatchTimer();
});

function loadRecentJoins() {
  try {
    const raw = localStorage.getItem(RECENT_JOIN_KEY);
    recentJoins.value = raw ? JSON.parse(raw) : [];
  } catch {
    recentJoins.value = [];
  }
}

function saveRecentJoin(token: string) {
  const t = token.trim();
  if (!t) return;
  const next = [t, ...recentJoins.value.filter((x) => x !== t)].slice(0, 5);
  recentJoins.value = next;
  localStorage.setItem(RECENT_JOIN_KEY, JSON.stringify(next));
}

function startMatchTimer() {
  stopMatchTimer();
  matchElapsed.value = 0;
  const start = Date.now();
  matchTimer = window.setInterval(() => {
    matchElapsed.value = Math.floor((Date.now() - start) / 1000);
  }, 1000);
}
function stopMatchTimer() {
  if (matchTimer) {
    clearInterval(matchTimer);
    matchTimer = null;
  }
  matchElapsed.value = 0;
}

function onQuickStart() {
  lobbyStore.setMatchCount(4);
  startMatch(4, { type: "MULTIPLE" });
}
function onCancel() {
  cancelMatch();
}

function saveProfile() {
  userStore.setNickname(nicknameInput.value.trim());
  userStore.setAvatar(avatarInput.value.trim());
  avatarErrored.value = false;
  ElMessage.success("已保存形象（可选）");
}

function resetProfile() {
  nicknameInput.value = "";
  avatarInput.value = "";
  avatarErrored.value = false;
  userStore.setNickname("");
  userStore.setAvatar("");
}

function logout() {
  userStore.logout();
  router.replace("/login");
}

// 创建房间：roomId=""，等 token 返回后再跳转
function onCreateRoom() {
  lobbyStore.setLastError("");
  creating.value = true;
  pendingCreate.value = true;

  if (pendingCreate.value) {
    lobbyStore.setLastJoinRoomId("");
    joinRoom("", {
    type: createType.value,
    level: createType.value === "SINGLE" ? createLevel.value : undefined,
    username: userStore.displayName,
  });
  }

  // 这里不立即跳转：等 ROOM_TOKEN 或 ROOM_STATE
  setTimeout(() => (creating.value = false), 300);
}

// 加入房间：先发 join 请求，等 ROOM_STATE 成功回包后再跳转（避免房间不存在还跳过去）
function onJoinRoom() {
  const token = joinToken.value.trim();
  if (!token) return;

  console.log('[Lobby] 开始加入房间:', token);
  lobbyStore.setLastError("");
  joining.value = true;
  pendingJoinToken.value = token;

  if (pendingJoinToken.value === token) {
    lobbyStore.setLastJoinRoomId(token);
    console.log('[Lobby] 发送加入房间请求:', { token, type: joinType.value, username: userStore.displayName });
    joinRoom(token, {
    type: joinType.value,
    level: joinType.value === "SINGLE" ? joinLevel.value : undefined,
    username: userStore.displayName,
  });
  }

  setTimeout(() => (joining.value = false), 300);
}

// 复制 token
async function copyToken() {
  const t = lobbyStore.createdToken;
  if (!t) return;
  try {
    await navigator.clipboard.writeText(t);
    ElMessage.success("已复制 Token");
  } catch {
    ElMessage.info("复制失败，请手动复制");
  }
}

watch(
  () => lobbyStore.status,
  (s) => {
    if (s === "matching") startMatchTimer();
    else stopMatchTimer();

    if (s === "matched" && (lobbyStore.roomId || matchedRoomId.value)) {
      matchedRoomId.value = lobbyStore.roomId || matchedRoomId.value;
      matchDialogVisible.value = true;
    }
  }
);

/**
 * 2) 创建房间：如果收到 ROOM_TOKEN，lobbyStore.createdToken 会被写入
 */
watch(
  () => lobbyStore.createdToken,
  (t) => {
    if (pendingCreate.value && t) {
      pendingCreate.value = false;
      lobbyStore.setLastJoinRoomId(t);
      // 进入房间
      router.replace(`/game/${t}`);
      // 清理，避免未来回大厅时误触显示
      lobbyStore.clearCreatedToken();
    }
  }
);

/**
 * 3) 加入房间：等到 ROOM_STATE 把 gameStore.roomId 写出来，且等于输入 token 才跳转
 *    同时兼容：创建房间后后端只广播 ROOM_STATE 不发 ROOM_TOKEN 的情况
 */
watch(
  () => gameStore.roomId,
  (rid) => {
    console.log('[Lobby] watch gameStore.roomId 触发:', rid);
    console.log('[Lobby] pendingJoinToken.value:', pendingJoinToken.value);
    console.log('[Lobby] pendingCreate.value:', pendingCreate.value);
    
    // join 成功
    if (pendingJoinToken.value && rid === pendingJoinToken.value) {
      console.log('[Lobby] 条件匹配，准备跳转到游戏界面');
      const token = pendingJoinToken.value;
      pendingJoinToken.value = "";
      lobbyStore.setLastJoinRoomId(token);
      saveRecentJoin(token);
      console.log('[Lobby] 执行路由跳转:', `/game/${token}`);
      router.replace(`/game/${token}`);
      return;
    }

    // create 兼容：若不发 ROOM_TOKEN，只靠 ROOM_STATE
    if (pendingCreate.value && rid) {
      console.log('[Lobby] 创建房间成功，跳转到游戏界面');
      pendingCreate.value = false;
      router.replace(`/game/${rid}`);
    }
  },
  { immediate: false, flush: 'post' }
);

function enterMatchedRoom() {
  const rid = matchedRoomId.value || lobbyStore.roomId;
  if (!rid) {
    matchDialogVisible.value = false;
    return;
  }
  matchDialogVisible.value = false;
  router.replace(`/game/${rid}`);
}
</script>

<style scoped>
.lobby-page {
  position: relative;
  min-height: 100vh;
  overflow: hidden;
  background: #05070f;
}

.bg {
  position: absolute;
  inset: 0;
  background-size: cover;
  background-position: center;
  transform: scale(1.05);
  filter: saturate(1.05) brightness(0.7) blur(1px);
}

.overlay {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(50% 50% at 50% 30%, rgba(10, 15, 24, 0.2), rgba(5, 7, 15, 0.8)),
    linear-gradient(145deg, rgba(5, 8, 15, 0.75), rgba(9, 15, 24, 0.6)),
    rgba(3, 4, 10, 0.55);
  backdrop-filter: blur(4px);
}

.content {
  position: relative;
  z-index: 1;
  max-width: 1220px;
  margin: 0 auto;
  padding: 28px 20px 36px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  color: #e9eef5;
  box-sizing: border-box;
}

.topbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 18px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.08);
  box-shadow: 0 20px 48px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(10px);
}
.brand .title {
  font-size: 20px;
  font-weight: 800;
  letter-spacing: 1px;
}
.brand .subtitle {
  font-size: 12px;
  opacity: 0.75;
}
.status {
  display: flex;
  align-items: center;
  gap: 10px;
}

.grid {
  display: grid;
  grid-template-columns: 320px 1fr 320px;
  gap: 14px;
  align-items: start;
}

.panel {
  background: linear-gradient(145deg, rgba(18, 26, 40, 0.7), rgba(10, 14, 24, 0.65));
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  box-shadow: 0 18px 38px rgba(0, 0, 0, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.12);
  color: #e9eef5;
  backdrop-filter: blur(10px);
}

.panel-title {
  font-weight: 900;
  letter-spacing: 0.6px;
  margin-bottom: 12px;
  font-size: 20px;
}

.profile-panel .panel-title {
  margin-bottom: 10px;
}

.profile-header {
  display: grid;
  grid-template-columns: 112px 1fr;
  gap: 12px;
  align-items: center;
  margin-bottom: 8px;
}

.avatar-frame {
  width: 112px;
  height: 112px;
  border-radius: 18px;
  overflow: hidden;
  background: linear-gradient(180deg, #1f2b3a, #0e121a);
  border: 2px solid #2f80ed;
  box-shadow: 0 10px 20px rgba(0, 0, 0, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.16);
  display: grid;
  place-items: center;
}
.avatar-frame img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.avatar-fallback {
  color: #dce6ff;
  font-weight: 800;
  letter-spacing: 1px;
}

.profile-meta {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.name-row {
  display: flex;
  align-items: baseline;
  gap: 8px;
}
.nickname {
  font-size: 18px;
  font-weight: 800;
}
.id-text {
  font-size: 12px;
  opacity: 0.75;
}
.profile-form {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 12px 0 4px;
}
.field {
  display: flex;
  align-items: center;
  gap: 10px;
}
.field.actions {
  align-items: center;
}
.label {
  width: 70px;
  opacity: 0.85;
}
.hint {
  font-size: 12px;
  opacity: 0.75;
}

.quick-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px;
  border-radius: 12px;
  background: linear-gradient(120deg, rgba(54, 118, 255, 0.08), rgba(93, 200, 255, 0.06));
  border: 1px solid rgba(255, 255, 255, 0.08);
}
.cta-title {
  font-size: 20px;
  font-weight: 900;
}
.cta-desc {
  font-size: 12px;
  opacity: 0.75;
}
.cta-actions,
.free-header {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  justify-content: space-between;
}
.cta-btn {
  padding: 12px 18px;
  font-weight: 900;
  border: 1px solid rgba(255, 255, 255, 0.2);
  background: linear-gradient(135deg, #5ad1ff, #3f7bff);
  box-shadow: 0 12px 28px rgba(63, 123, 255, 0.35), 0 0 0 1px rgba(255, 255, 255, 0.12) inset;
}
.ghost {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.24);
  color: #e9eef5;
  box-shadow: none;
}

.tab-block .section {
  margin: 12px 0;
  display: flex;
  gap: 12px;
  align-items: center;
  flex-wrap: wrap;
}

.status-banner {
  margin-top: 12px;
  padding: 12px 14px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.05), rgba(255, 255, 255, 0.02));
}
.status-banner.matching {
  border-color: rgba(255, 188, 87, 0.4);
  background: rgba(255, 188, 87, 0.12);
}
.status-banner.matched {
  border-color: rgba(93, 214, 150, 0.35);
  background: rgba(93, 214, 150, 0.12);
}
.status-text {
  font-weight: 800;
  display: flex;
  align-items: center;
  gap: 8px;
}

.free-section {
  margin-top: 14px;
  padding: 12px;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.05);
  background: rgba(255, 255, 255, 0.03);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.picker-row {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
.picker-label {
  width: 56px;
  opacity: 0.8;
}
.pill-group {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.pill {
  padding: 10px 14px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #e9eef5;
  cursor: pointer;
  transition: all 0.12s ease;
}
.pill.small {
  padding: 8px 12px;
}
.pill:hover {
  background: rgba(255, 255, 255, 0.12);
}
.pill:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.pill.active {
  background: linear-gradient(120deg, #5fc3ff, #3b83ff);
  border-color: rgba(255, 255, 255, 0.2);
  color: #0a1020;
  font-weight: 800;
}

.badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 800;
  color: #0a0f18;
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.3);
}
.badge.success {
  background: linear-gradient(135deg, #7bffbe, #39d78e);
}
.badge.info {
  background: linear-gradient(135deg, #9ed4ff, #5aa0ff);
}
.badge.warn {
  background: linear-gradient(135deg, #ffd18a, #ff9e48);
}
.token-box {
  margin-top: 12px;
  padding: 10px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.04);
}
.token-title {
  font-weight: 700;
  margin-bottom: 8px;
}
.token-row {
  display: flex;
  gap: 8px;
}

.info-panel .list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 0;
  margin: 0;
  list-style: none;
}
.list-item {
  padding: 10px 12px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.05);
}
.list-title {
  font-weight: 800;
  margin-bottom: 4px;
}
.list-desc {
  font-size: 13px;
  opacity: 0.78;
}

.rank-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.rank-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.05);
}
.rank-left {
  display: flex;
  align-items: center;
  gap: 10px;
}
.rank-index {
  width: 32px;
  height: 32px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.08);
  display: grid;
  place-items: center;
  font-weight: 800;
}
.rank-name {
  font-weight: 700;
}
.rank-score {
  font-weight: 800;
}

.error-banner {
  margin-top: 10px;
}

@media (max-width: 1100px) {
  .grid {
    grid-template-columns: 1fr;
  }
  .main-panel {
    order: -1;
  }
}
</style>
