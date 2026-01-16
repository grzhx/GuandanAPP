<template>
  <div class="table-root">
    <!-- 远景背景（后续可换成真实图片/视频） -->
    <div class="scene"></div>

    <!-- 牌桌主体 -->
    <div class="table">
      <div class="table-surface"></div>
<!-- 中心聚焦光：把注意力拉到出牌区 -->
<div class="table-focus"></div>
<div class="table-vignette"></div>


      <!-- 顶部HUD插槽（roomId、设置、返回等） -->
      <div class="hud">
        <slot name="hud" />
      </div>

      <!-- 桌面内容区：座位/中间出牌区等都放这里 -->
      <div class="content">
        <slot />
      </div>

      <!-- Seat layer: place avatars on four sides -->
      <div class="seat-layer">
        <slot name="seats" />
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
/* 让组件本身就是 100vw/100vh */
.table-root {
  width: 100vw;
  height: 100vh;
  position: relative;
  overflow: hidden;
  background: #071018;
}

/* 牌桌主体：改成全屏铺满 */
.table {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  left: 0;
  top: 0;
  transform: none;

  /* 全屏桌沿更像“铺在屏幕上” */
  border-radius: 0;
  overflow: hidden;

  /* 桌沿厚度（自适应） */
  --trim: clamp(14px, 2.2vw, 26px);
  /* 玩家相关位置：供头像/操作条共用，可被父级覆盖 */
  --my-seat-left: clamp(120px, 24vw, 320px);
  --my-seat-bottom: clamp(200px, 24vh, 280px);
  --my-action-offset: clamp(140px, 18vw, 240px);
  --my-action-bottom: clamp(230px, 28vh, 340px);

  background: linear-gradient(180deg, rgba(40, 25, 15, 0.95), rgba(12, 7, 6, 0.98));
  box-shadow:
    0 30px 80px rgba(0,0,0,0.55),
    inset 0 1px 0 rgba(255,255,255,0.10),
    inset 0 -12px 32px rgba(0,0,0,0.55);
}

/* 桌沿伪元素也要全屏无圆角 */
.table::before {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: 0;
  background:
    linear-gradient(180deg, rgba(255,255,255,0.14), rgba(255,255,255,0) 24%),
    repeating-linear-gradient(90deg,
      rgba(255,255,255,0.03) 0px,
      rgba(255,255,255,0.03) 2px,
      rgba(0,0,0,0) 14px,
      rgba(0,0,0,0) 24px),
    radial-gradient(1200px 600px at 50% 10%, rgba(255,190,120,0.10), rgba(0,0,0,0) 55%),
    linear-gradient(180deg, rgba(56, 34, 20, 0.95), rgba(18, 10, 8, 0.98));
  opacity: 0.95;
}

/* 桌面/聚焦光/暗角/内容区：统一改为基于桌沿厚度 inset */
.table-surface,
.table-focus,
.table-vignette,
.content {
  inset: var(--trim);
  border-radius: calc(var(--trim) - 4px);
}

.table-surface {
  position: absolute;
  background-color: #0f5a36;
  /* 你原来的 felt 纹理背景保持不变（下面省略，直接保留原有 background-image 那一段即可） */
}

/* HUD 与手牌区位置也相对桌沿内缩，保证铺满后不贴边 */
.hud {
  position: absolute;
  left: calc(var(--trim) + 6px);
  right: calc(var(--trim) + 6px);
  top: calc(var(--trim) - 4px);
  z-index: 6;
}

.content {
  position: absolute;
  inset: var(--trim);
  z-index: 4;
}

.seat-layer {
  position: absolute;
  inset: var(--trim);
  z-index: 5;
  pointer-events: none;
}

.seat-layer :deep(.seat) {
  pointer-events: auto;
}

.action-bar {
  position: absolute;
  left: calc(var(--my-seat-left) + var(--my-action-offset));
  bottom: var(--my-action-bottom);
  transform: none;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  border-radius: 999px;
  background: rgba(0,0,0,0.28);
  border: 1px solid rgba(255,255,255,0.14);
  box-shadow: 0 10px 24px rgba(0,0,0,0.30), inset 0 1px 0 rgba(255,255,255,0.12);
  backdrop-filter: blur(12px);
  z-index: 7;
}

.action-bar .btn {
  min-width: 82px;
  padding: 10px 18px;
  border: none;
  border-radius: 12px;
  font-weight: 800;
  letter-spacing: 1px;
  color: #fff;
  cursor: pointer;
  transition: transform 0.12s ease, box-shadow 0.12s ease, filter 0.12s ease;
}

.action-bar .btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 10px 20px rgba(0,0,0,0.25);
}

.action-bar .btn:active {
  transform: translateY(0);
  filter: brightness(0.96);
}

.action-bar .btn.hint {
  background: linear-gradient(180deg, #3aa1ff, #1b7ad6);
}

.action-bar .btn.pass {
  background: linear-gradient(180deg, #777c85, #4c4f57);
}

.action-bar .btn.play {
  background: linear-gradient(180deg, #ffb347, #ff8c2b);
}

/* 底部手牌区：不再受 min(1100px) 过度限制，跟随全屏桌面扩展 */
.hand-slot {
  position: absolute;
  left: 50%;
  bottom: calc(var(--trim) - 4px);
  transform: translateX(-50%);
  width: calc(100% - (var(--trim) + var(--trim)));
  max-width: 1600px;
  z-index: 8;
}

</style>


