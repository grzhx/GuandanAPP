<template>
  <div class="lobby-page">
    <div class="bg" :style="{ backgroundImage: `url(${bgUrl})` }"></div>
    <div class="overlay"></div>

    <div class="page">
      <el-card class="card">
        <template #header>
          <div class="header">
            <div>大厅</div>
            <div class="right">
              <el-tag :type="lobbyStore.wsConnected ? 'success' : 'info'">
                WS: {{ lobbyStore.wsConnected ? "已连接" : "未连接" }}
              </el-tag>
              <el-button size="small" @click="logout">退出</el-button>
            </div>
          </div>
        </template>

        <div class="profile-card">
          <div class="avatar-preview">
            <div class="avatar-frame">
              <img
                v-if="avatarInput && !avatarErrored"
                :src="avatarInput"
                alt="avatar"
                @error="avatarErrored = true"
              />
              <div v-else class="avatar-fallback">头像</div>
            </div>
            <div class="avatar-hint">可选：自定义头像</div>
          </div>
          <div class="profile-form">
            <div class="field">
              <div class="label wide">昵称</div>
              <el-input
                v-model="nicknameInput"
                placeholder="可选，最多12字"
                maxlength="12"
                show-word-limit
              />
            </div>
            <div class="field">
              <div class="label wide">头像 URL</div>
              <el-input
                v-model="avatarInput"
                placeholder="可选，放 public/ 或在线图片地址"
                clearable
                @input="avatarErrored = false"
              />
            </div>
            <div class="field actions">
              <el-button type="primary" size="small" @click="saveProfile">保存形象</el-button>
              <el-button size="small" @click="resetProfile">清空</el-button>
              <div class="hint">不设置也能直接匹配/入座；默认展示用户名。</div>
            </div>
          </div>
        </div>

        <el-row :gutter="16">
          <!-- 左：原匹配功能 -->
          <el-col :span="12">
            <el-card class="subcard" shadow="never">
              <template #header>
                <div class="subheader">快速匹配</div>
              </template>

              <div class="section">
                <div class="label">匹配人数</div>
                <el-radio-group v-model="lobbyStore.matchCount" :disabled="lobbyStore.status === 'matching'">
                  <el-radio-button :label="1">1人</el-radio-button>
                  <el-radio-button :label="2">2人</el-radio-button>
                  <el-radio-button :label="3">3人</el-radio-button>
                  <el-radio-button :label="4">4人</el-radio-button>
                </el-radio-group>
              </div>

              <div class="section">
                <el-button type="primary" :disabled="lobbyStore.status === 'matching'" @click="onStart">
                  开始匹配
                </el-button>
                <el-button :disabled="lobbyStore.status !== 'matching'" @click="onCancel">
                  取消匹配
                </el-button>
              </div>

              <el-divider />

              <div class="section">
                <div class="label">状态</div>
                <div>
                  <el-tag v-if="lobbyStore.status === 'idle'">空闲</el-tag>
                  <el-tag v-else-if="lobbyStore.status === 'matching'" type="warning">
                    匹配中 {{ lobbyStore.progress }}/{{ lobbyStore.total || lobbyStore.matchCount }}
                  </el-tag>
                  <el-tag v-else type="success">匹配成功</el-tag>
                </div>
              </div>
            </el-card>
          </el-col>

          <!-- 右：建房 / 加入房 -->
          <el-col :span="12">
            <el-card class="subcard" shadow="never">
              <template #header>
                <div class="subheader">建房 / 加入房</div>
              </template>

              <el-tabs v-model="tab">
                <!-- 创建房间 -->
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
                    <div class="hint">2-14(可按后端规则调整)</div>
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

                <!-- 加入房间 -->
                <el-tab-pane label="加入房间" name="join">
                  <div class="section">
                    <div class="label">Token</div>
                    <el-input v-model="joinToken" placeholder="输入房间 Token" clearable />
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
            </el-card>
          </el-col>
        </el-row>

        <el-alert
          v-if="lobbyStore.lastError"
          type="error"
          :closable="false"
          :title="lobbyStore.lastError"
          style="margin-top: 12px"
        />
      </el-card>
    </div>
  </div>
</template>

<script setup lang="ts">
import bgUrl from "@/assets/lobby/bg.jpg?url";
import { watch, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { ElMessage } from "element-plus";
import { useUserStore } from "@/store/user.store";
import { useLobbyStore } from "@/store/lobby.store";
import { useGameStore } from "@/store/game.store";
import { useMatchmaking } from "@/composables/useMatchmaking";
import type { RoomType } from "@/ws/events";

const router = useRouter();
const userStore = useUserStore();
const lobbyStore = useLobbyStore();
const gameStore = useGameStore();
const { startMatch, cancelMatch, ensureConnected, joinRoom } = useMatchmaking();

const tab = ref<"create" | "join">("create");

const createType = ref<RoomType>("MULTIPLE");
const createLevel = ref(2);
const creating = ref(false);
const pendingCreate = ref(false);

const joinToken = ref("");
const joinType = ref<RoomType>("MULTIPLE");
const joinLevel = ref(2);
const joining = ref(false);
const pendingJoinToken = ref("");

const nicknameInput = ref("");
const avatarInput = ref("");
const avatarErrored = ref(false);

// 进入大厅就连 WS，并预加载本地头像/昵称
onMounted(() => {
  userStore.loadFromStorage();
  nicknameInput.value = userStore.user.nickname || "";
  avatarInput.value = userStore.user.avatar || "";
  ensureConnected();
});

// 原匹配
function onStart() {
  startMatch(lobbyStore.matchCount);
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

  joinRoom("", {
    type: createType.value,
    level: createType.value === "SINGLE" ? createLevel.value : undefined,
    username: userStore.displayName,
  });

  // 这里不立刻跳转：等 ROOM_TOKEN 或 ROOM_STATE
  setTimeout(() => (creating.value = false), 300);
}

// 加入房间：先发 join 请求，等 ROOM_STATE 成功回包后再跳转（避免房间不存在还跳过去）
function onJoinRoom() {
  const token = joinToken.value.trim();
  if (!token) return;

  lobbyStore.setLastError("");
  joining.value = true;
  pendingJoinToken.value = token;

  joinRoom(token, {
    type: joinType.value,
    level: joinType.value === "SINGLE" ? joinLevel.value : undefined,
    username: userStore.displayName,
  });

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

/**
 * 跳转逻辑
 * 1) 匹配成功：沿用你原逻辑
 */
watch(
  () => lobbyStore.status,
  (s) => {
    if (s === "matched" && lobbyStore.roomId) {
      router.replace(`/game/${lobbyStore.roomId}`);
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
      // 进入房间
      router.replace(`/game/${t}`);
      // 清理，避免未来回大厅时误触显示
      lobbyStore.clearCreatedToken();
    }
  }
);

/**
 * 3) 加入房间：等待 ROOM_STATE 把 gameStore.roomId 写出来，且等于输入 token 才跳转
 *    同时也兼容：创建房间后后端只广播 ROOM_STATE 不发 ROOM_TOKEN 的情况
 */
watch(
  () => gameStore.roomId,
  (rid) => {
    // join 成功
    if (pendingJoinToken.value && rid === pendingJoinToken.value) {
      const token = pendingJoinToken.value;
      pendingJoinToken.value = "";
      router.replace(`/game/${token}`);
      return;
    }

    // create 兼容：若不发 ROOM_TOKEN，只靠 ROOM_STATE
    if (pendingCreate.value && rid) {
      pendingCreate.value = false;
      router.replace(`/game/${rid}`);
    }
  }
);
</script>

<style scoped>
.lobby-page {
  position: relative;
  height: 100vh;
  overflow: hidden;
  background: #0b0f1a;
}

.bg {
  position: absolute;
  inset: 0;
  background-size: cover;
  background-position: center;
  transform: scale(1.04);
  filter: saturate(1.05) brightness(0.9);
}

.overlay {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(60% 60% at 50% 30%, rgba(0,0,0,0.10), rgba(0,0,0,0.55)),
    linear-gradient(to bottom, rgba(0,0,0,0.10), rgba(0,0,0,0.70));
}

.page {
  position: relative;
  z-index: 1;
  height: 100%;
  padding: 24px;
  box-sizing: border-box;
  display: grid;
  place-items: start center;
}

.card {
  width: 980px;
  border-radius: 18px;
  backdrop-filter: blur(10px);
  background: rgba(255, 255, 255, 0.86);
  box-shadow: 0 18px 40px rgba(0,0,0,0.25);
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.right {
  display: flex;
  gap: 10px;
  align-items: center;
}

.profile-card {
  display: grid;
  grid-template-columns: 140px 1fr;
  gap: 16px;
  padding: 14px 12px 6px;
  margin-bottom: 6px;
  align-items: center;
  background: linear-gradient(120deg, rgba(0,0,0,0.06), rgba(255,255,255,0.12));
  border-radius: 12px;
  border: 1px solid rgba(0,0,0,0.04);
}
.avatar-preview {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}
.avatar-frame {
  width: 96px;
  height: 96px;
  border-radius: 16px;
  overflow: hidden;
  background: linear-gradient(180deg, #1f2b3a, #0e121a);
  border: 2px solid #2f80ed;
  box-shadow: 0 10px 20px rgba(0,0,0,0.20), inset 0 1px 0 rgba(255,255,255,0.16);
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
.avatar-hint {
  font-size: 12px;
  opacity: 0.7;
}
.profile-form {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.field {
  display: flex;
  align-items: center;
  gap: 10px;
}
.field.actions {
  align-items: center;
}
.label.wide {
  width: 72px;
  text-align: right;
}

.subcard {
  border-radius: 14px;
}

.subheader {
  font-weight: 800;
}

.section {
  margin: 12px 0;
  display: flex;
  gap: 12px;
  align-items: center;
  flex-wrap: wrap;
}
.label {
  width: 64px;
  opacity: 0.8;
}
.hint {
  font-size: 12px;
  opacity: 0.75;
}

.token-box {
  margin-top: 12px;
  padding: 10px;
  border-radius: 12px;
  background: rgba(0,0,0,0.04);
}
.token-title {
  font-weight: 700;
  margin-bottom: 8px;
}
.token-row {
  display: flex;
  gap: 8px;
}
</style>
