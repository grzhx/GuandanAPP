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
import { watch, onMounted } from "vue";
import { useRouter } from "vue-router";
import { useUserStore } from "@/store/user.store";
import { useLobbyStore } from "@/store/lobby.store";
import { useMatchmaking } from "@/composables/useMatchmaking";

const router = useRouter();
const userStore = useUserStore();
const lobbyStore = useLobbyStore();
const { startMatch, cancelMatch, ensureConnected } = useMatchmaking();

onMounted(() => {
  // 进入大厅就尝试连 WS（Mock/真实都行）
  ensureConnected();
});

function onStart() {
  startMatch(lobbyStore.matchCount);
}

function onCancel() {
  cancelMatch();
}

function logout() {
  userStore.logout();
  router.replace("/login");
}

// 匹配成功自动跳转
watch(
  () => lobbyStore.status,
  (s) => {
    if (s === "matched" && lobbyStore.roomId) {
      router.replace(`/game/${lobbyStore.roomId}`);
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
  width: 720px;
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

.section {
  margin: 12px 0;
  display: flex;
  gap: 12px;
  align-items: center;
}
.label {
  width: 80px;
  opacity: 0.8;
}
</style>
