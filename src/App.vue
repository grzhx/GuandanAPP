<!-- src/App.vue -->
<template>
  <router-view />

  <!-- 全局音频控制面板 -->
  <div class="audio-control-panel">
    <!-- 主控制按钮 -->
    <button class="bgm-toggle" type="button" @click="togglePanel">
      <span class="icon">🎵</span>
      <span class="text">{{ isBgmPlaying ? "音乐" : "音乐" }}</span>
    </button>

    <!-- 音量控制面板（可展开/收起） -->
    <div v-if="showPanel" class="volume-panel">
      <div class="panel-header">
        <span>音频设置</span>
        <button class="close-btn" @click="showPanel = false">×</button>
      </div>

      <div class="volume-control">
        <div class="volume-item">
          <label>背景音乐</label>
          <div class="slider-wrapper">
            <input
              type="range"
              min="0"
              max="100"
              :value="bgmVolume * 100"
              @input="onBgmVolumeChange"
              class="volume-slider"
            />
            <span class="volume-value">{{ Math.round(bgmVolume * 100) }}%</span>
          </div>
        </div>

        <div class="volume-item">
          <label>游戏音效</label>
          <div class="slider-wrapper">
            <input
              type="range"
              min="0"
              max="100"
              :value="soundEffectVolume * 100"
              @input="onSoundEffectVolumeChange"
              class="volume-slider"
            />
            <span class="volume-value">{{ Math.round(soundEffectVolume * 100) }}%</span>
          </div>
        </div>
      </div>

      <div class="panel-footer">
        <button class="toggle-btn" @click="toggleBgm">
          {{ isBgmPlaying ? "暂停音乐" : "播放音乐" }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import { setSoundEffectVolume, getSoundEffectVolume } from "@/utils/sound";

const isBgmPlaying = ref(false);
const showPanel = ref(false);
const bgmVolume = ref(0.3); // 背景音乐音量（0.0-1.0）
const soundEffectVolume = ref(0.7); // 音效音量（0.0-1.0）

let bgmAudio: HTMLAudioElement | null = null;

const ensureAudio = () => {
  if (!bgmAudio) {
    bgmAudio = new Audio("/audio/bgm.mp3");
    bgmAudio.loop = true;
    bgmAudio.volume = bgmVolume.value;
  }
};

const playBgm = async () => {
  ensureAudio();
  if (!bgmAudio) return;
  try {
    await bgmAudio.play();
    isBgmPlaying.value = true;
  } catch (error) {
    console.warn("背景音乐播放被浏览器拦截，需用户手动点击按钮。", error);
  }
};

const pauseBgm = () => {
  if (!bgmAudio) return;
  bgmAudio.pause();
  isBgmPlaying.value = false;
};

const toggleBgm = () => {
  if (isBgmPlaying.value) {
    pauseBgm();
  } else {
    playBgm();
  }
};

const togglePanel = () => {
  showPanel.value = !showPanel.value;
};

const onBgmVolumeChange = (e: Event) => {
  const target = e.target as HTMLInputElement;
  const volume = parseInt(target.value) / 100;
  bgmVolume.value = volume;
  if (bgmAudio) {
    bgmAudio.volume = volume;
  }
};

const onSoundEffectVolumeChange = (e: Event) => {
  const target = e.target as HTMLInputElement;
  const volume = parseInt(target.value) / 100;
  soundEffectVolume.value = volume;
  setSoundEffectVolume(volume);
};

onMounted(() => {
  ensureAudio();
  // 初始化音效音量
  soundEffectVolume.value = getSoundEffectVolume();
});

onBeforeUnmount(() => {
  if (bgmAudio) {
    bgmAudio.pause();
    bgmAudio = null;
  }
});
</script>

<style>
/* 先放一个基础样式，避免各页面抖动 */
html,
body,
#app {
  height: 100%;
  margin: 0;
}

/* 音频控制面板容器 */
.audio-control-panel {
  position: fixed;
  right: 16px;
  bottom: 16px;
  z-index: 1000;
}

/* 主控制按钮 */
.bgm-toggle {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 16px;
  border-radius: 999px;
  border: none;
  background-color: #409eff;
  color: #fff;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  transition: background-color 0.2s ease, transform 0.1s ease,
    box-shadow 0.1s ease;
}

.bgm-toggle:hover {
  background-color: #66b1ff;
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
}

.bgm-toggle:active {
  transform: translateY(0);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.2);
}

.bgm-toggle .icon {
  font-size: 16px;
}

.bgm-toggle .text {
  font-size: 13px;
}

/* 音量控制面板 */
.volume-panel {
  position: absolute;
  right: 0;
  bottom: 60px;
  width: 280px;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
  overflow: hidden;
  animation: slideUp 0.2s ease-out;
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 16px;
  background: linear-gradient(135deg, #409eff 0%, #66b1ff 100%);
  color: #fff;
  font-weight: 600;
  font-size: 15px;
}

.close-btn {
  width: 24px;
  height: 24px;
  border: none;
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
  border-radius: 50%;
  cursor: pointer;
  font-size: 18px;
  line-height: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background-color 0.2s ease;
}

.close-btn:hover {
  background: rgba(255, 255, 255, 0.3);
}

.volume-control {
  padding: 16px;
}

.volume-item {
  margin-bottom: 20px;
}

.volume-item:last-child {
  margin-bottom: 0;
}

.volume-item label {
  display: block;
  margin-bottom: 8px;
  font-size: 13px;
  font-weight: 500;
  color: #333;
}

.slider-wrapper {
  display: flex;
  align-items: center;
  gap: 12px;
}

.volume-slider {
  flex: 1;
  height: 6px;
  border-radius: 3px;
  background: #e4e7ed;
  outline: none;
  -webkit-appearance: none;
  appearance: none;
}

.volume-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #409eff;
  cursor: pointer;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
  transition: background-color 0.2s ease;
}

.volume-slider::-webkit-slider-thumb:hover {
  background: #66b1ff;
}

.volume-slider::-moz-range-thumb {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #409eff;
  cursor: pointer;
  border: none;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
  transition: background-color 0.2s ease;
}

.volume-slider::-moz-range-thumb:hover {
  background: #66b1ff;
}

.volume-value {
  min-width: 40px;
  text-align: right;
  font-size: 12px;
  color: #666;
  font-weight: 500;
}

.panel-footer {
  padding: 12px 16px;
  border-top: 1px solid #e4e7ed;
  background: #f5f7fa;
}

.toggle-btn {
  width: 100%;
  padding: 8px 16px;
  border: none;
  border-radius: 6px;
  background: #409eff;
  color: #fff;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.2s ease;
}

.toggle-btn:hover {
  background: #66b1ff;
}

.toggle-btn:active {
  background: #3a8ee6;
}
</style>
