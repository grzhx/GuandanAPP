<template>
  <div class="table-root">
    <!-- 远景背景（后续可换成真实图片/视频） -->
    <div class="scene"></div>

    <!-- 牌桌主体 -->
    <div class="table">
      <div class="table-surface"></div>
      <div class="table-vignette"></div>

      <!-- 顶部HUD插槽（roomId、设置、返回等） -->
      <div class="hud">
        <slot name="hud" />
      </div>

      <!-- 桌面内容区：座位/中间出牌区等都放这里 -->
      <div class="content">
        <slot />
      </div>

      <!-- 中间按钮区（仅UI） -->
      <div class="action-bar">
        <button class="btn hint" @click="$emit('hint')">提示</button>
        <button class="btn pass" @click="$emit('pass')">不要</button>
        <button class="btn play" @click="$emit('play')">出牌</button>
      </div>

      <!-- 底部手牌插槽 -->
      <div class="hand-slot">
        <slot name="hand" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
defineEmits<{
  (e: "hint"): void;
  (e: "pass"): void;
  (e: "play"): void;
}>();
</script>

<style scoped>
.table-root {
  height: 100%;
  width: 100%;
  position: relative;
  overflow: hidden;
  background: #0b1520;
}

/* 远景：纯CSS模拟（你后续可替换为图片） */
.scene {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(900px 420px at 50% 0%, rgba(255,255,255,0.18), rgba(255,255,255,0) 55%),
    linear-gradient(to bottom,
      rgba(65, 160, 220, 0.70) 0%,
      rgba(65, 160, 220, 0.30) 28%,
      rgba(250, 220, 170, 0.18) 42%,
      rgba(25, 95, 55, 0.55) 70%,
      rgba(10, 35, 22, 0.9) 100%);
  filter: saturate(1.1);
}

.table {
  position: absolute;
  left: 50%;
  top: 58%;
  transform: translate(-50%, -50%);
  width: min(1400px, 96vw);
  height: min(740px, 86vh);
  border-radius: 28px;
  overflow: hidden;
  background: linear-gradient(to bottom, rgba(0,0,0,0.22), rgba(0,0,0,0.55));
  box-shadow:
    0 24px 60px rgba(0,0,0,0.45),
    inset 0 0 0 10px rgba(90, 55, 25, 0.55),
    inset 0 0 0 16px rgba(15, 10, 8, 0.55);
}

/* 绿色桌面+格纹 */
.table-surface {
  position: absolute;
  inset: 16px;
  border-radius: 22px;
  background:
    linear-gradient(180deg, rgba(50, 180, 95, 0.22), rgba(0,0,0,0) 60%),
    repeating-linear-gradient(0deg, rgba(255,255,255,0.06), rgba(255,255,255,0.06) 1px, rgba(0,0,0,0) 22px),
    repeating-linear-gradient(90deg, rgba(255,255,255,0.06), rgba(255,255,255,0.06) 1px, rgba(0,0,0,0) 22px),
    radial-gradient(1100px 520px at 50% 18%, rgba(255,255,255,0.18), rgba(0,0,0,0.10) 60%),
    linear-gradient(180deg, rgba(35, 150, 70, 0.92), rgba(18, 105, 52, 0.94));
  box-shadow:
    inset 0 18px 60px rgba(0,0,0,0.18),
    inset 0 -26px 70px rgba(0,0,0,0.24);
}

.table-vignette {
  position: absolute;
  inset: 16px;
  border-radius: 22px;
  background: radial-gradient(900px 520px at 50% 45%, rgba(0,0,0,0.05), rgba(0,0,0,0.55));
  pointer-events: none;
}

/* HUD */
.hud {
  position: absolute;
  left: 22px;
  right: 22px;
  top: 18px;
  z-index: 6;
}

/* 内容区（座位/中间显示等） */
.content {
  position: absolute;
  inset: 16px;
  border-radius: 22px;
  z-index: 4;
}

/* 中间按钮条 */
.action-bar {
  position: absolute;
  left: 50%;
  top: 52%;
  transform: translate(-50%, -50%);
  display: flex;
  gap: 18px;
  align-items: center;
  z-index: 7;
}

.btn {
  width: 170px;
  height: 56px;
  border-radius: 999px;
  border: 1px solid rgba(255,255,255,0.22);
  font-size: 22px;
  font-weight: 900;
  letter-spacing: 2px;
  color: rgba(255,255,255,0.95);
  cursor: pointer;
  user-select: none;
  box-shadow: 0 14px 28px rgba(0,0,0,0.28);
  transition: transform 120ms ease, filter 120ms ease;
}
.btn:hover { transform: translateY(-1px); filter: brightness(1.05); }
.btn:active { transform: translateY(1px) scale(0.99); }

.btn.hint { background: linear-gradient(180deg, rgba(60, 200, 110, 0.95), rgba(25, 135, 70, 0.95)); }
.btn.pass { background: linear-gradient(180deg, rgba(160, 160, 160, 0.90), rgba(95, 95, 95, 0.95)); }
.btn.play { background: linear-gradient(180deg, rgba(255, 195, 60, 0.98), rgba(210, 120, 20, 0.98)); }

/* 底部手牌区域 */
.hand-slot {
  position: absolute;
  left: 50%;
  bottom: 18px;
  transform: translateX(-50%);
  width: min(1100px, 96%);
  z-index: 8;
}
</style>
