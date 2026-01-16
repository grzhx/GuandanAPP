<template>
  <transition name="effect-burst">
    <div v-if="visible && current" class="effect-overlay" :class="[`from-${current.fromSeat || 'bottom'}`, current.typeKey]">
      <div class="glow"></div>
      <div class="ring"></div>
      <div v-if="current.typeKey === 'steel'" class="ring ring-pulse"></div>
      <div v-if="isBlast" class="ring blast-ring"></div>
      <div class="label" :class="labelClass">
        <span class="key">{{ current.typeName || "出牌" }}</span>
      </div>
      <div v-if="current.typeKey === 'straight'" class="sweep"></div>
      <div v-if="isBlast" class="flash"></div>
      <div v-if="isBlast" class="particles">
        <span v-for="n in particles" :key="n" class="particle" :style="particleStyle(n)"></span>
      </div>
    </div>
  </transition>
</template>

<script setup lang="ts">
import { ref, nextTick, computed } from "vue";

export interface EffectPayload {
  typeKey: "straight" | "steel" | "bomb" | "straight_flush" | "joker_bomb" | "other";
  typeName: string;
  fromSeat?: "top" | "left" | "right" | "bottom";
}

const current = ref<EffectPayload | null>(null);
const visible = ref(false);

const isBlast = computed(() => current.value?.typeKey === "bomb" || current.value?.typeKey === "joker_bomb");
const particles = computed(() => (isBlast.value ? 16 : 0));

function play(payload: EffectPayload) {
  current.value = payload;
  visible.value = false;
  nextTick(() => {
    visible.value = true;
    setTimeout(() => (visible.value = false), 1400);
  });
}

function particleStyle(n: number) {
  const angle = (360 / particles.value) * n;
  const dist = 90 + (n % 5) * 8;
  const scale = 0.9 + (n % 3) * 0.1;
  return {
    "--angle": `${angle}deg`,
    "--dist": `${dist}px`,
    transform: `rotate(${angle}deg) translateX(0) scale(${scale})`,
    animationDuration: `${0.85 + (n % 5) * 0.08}s`,
  };
}

const labelClass = computed(() => {
  const key = current.value?.typeKey;
  return {
    steel: key === "steel",
    bomb: key === "bomb" || key === "joker_bomb",
  };
});

defineExpose({ play });
</script>

<style scoped>
.effect-overlay {
  position: absolute;
  left: 50%;
  top: 42%;
  transform: translate(-50%, -50%);
  width: 260px;
  height: 140px;
  display: grid;
  place-items: center;
  pointer-events: none;
  filter: drop-shadow(0 8px 18px rgba(0, 0, 0, 0.35));
}
.effect-overlay.from-left {
  left: 35%;
}
.effect-overlay.from-right {
  left: 65%;
}
.glow {
  position: absolute;
  inset: 0;
  border-radius: 24px;
  background: radial-gradient(circle at 50% 50%, rgba(255, 205, 120, 0.35), rgba(255, 255, 255, 0));
  opacity: 0.8;
}
.ring {
  position: absolute;
  width: 220px;
  height: 90px;
  border-radius: 999px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0.02));
  box-shadow: 0 0 30px rgba(255, 198, 110, 0.28), inset 0 0 12px rgba(255, 255, 255, 0.15);
}
.ring-pulse {
  animation: steel-ring 0.8s ease-out forwards;
  border-color: rgba(150, 200, 255, 0.55);
  box-shadow: 0 0 24px rgba(140, 200, 255, 0.35), inset 0 0 14px rgba(255, 255, 255, 0.2);
}
.blast-ring {
  animation: blast-ring 0.7s ease-out forwards;
  border-color: rgba(255, 120, 60, 0.6);
  box-shadow: 0 0 26px rgba(255, 150, 90, 0.4), inset 0 0 16px rgba(255, 255, 255, 0.25);
}
.label {
  position: relative;
  padding: 12px 20px;
  border-radius: 12px;
  background: linear-gradient(120deg, rgba(255, 189, 99, 0.9), rgba(255, 119, 86, 0.9));
  box-shadow: 0 8px 20px rgba(255, 150, 90, 0.45), 0 0 0 1px rgba(255, 255, 255, 0.28) inset;
  color: #1b0d08;
}
.label.steel {
  animation: steel-bounce 0.35s ease-out 2;
}
.label.bomb {
  background: linear-gradient(120deg, #ffdf8a, #ff5f45);
  box-shadow: 0 10px 24px rgba(255, 95, 69, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.3) inset;
  color: #2c0c00;
  animation: blast-bounce 0.35s ease-out 1;
}
.label .key {
  font-weight: 900;
  font-size: 18px;
  letter-spacing: 2px;
}

.straight .glow {
  background: radial-gradient(circle at 50% 50%, rgba(120, 200, 255, 0.35), rgba(255, 255, 255, 0));
}

.sweep {
  position: absolute;
  left: -30%;
  top: 0;
  width: 60%;
  height: 100%;
  background: linear-gradient(120deg, rgba(120, 200, 255, 0.0) 0%, rgba(120, 200, 255, 0.35) 40%, rgba(255, 255, 255, 0.0) 70%);
  filter: blur(2px);
  animation: sweep 1.2s ease forwards;
  pointer-events: none;
}

.flash {
  position: absolute;
  inset: 0;
  border-radius: 28px;
  background: radial-gradient(circle at 50% 50%, rgba(255, 220, 160, 0.5), rgba(255, 255, 255, 0));
  mix-blend-mode: screen;
  animation: flash 0.4s ease;
}
.particles {
  position: absolute;
  inset: 0;
}
.particle {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: radial-gradient(circle, #fff 0%, #ff9e62 60%, rgba(255, 90, 55, 0.8) 100%);
  animation: particle 0.9s ease-out forwards;
  transform-origin: center;
}
.particle::after {
  content: "";
  position: absolute;
  inset: -4px;
  border-radius: 999px;
  box-shadow: 0 0 12px rgba(255, 150, 90, 0.7);
}

@keyframes sweep {
  from {
    transform: translateX(-40%);
    opacity: 0.6;
  }
  to {
    transform: translateX(180%);
    opacity: 0;
  }
}

@keyframes flash {
  from {
    opacity: 0.8;
  }
  to {
    opacity: 0;
  }
}

@keyframes particle {
  from {
    transform: rotate(var(--angle)) translateX(0) scale(1);
    opacity: 1;
  }
  to {
    transform: rotate(var(--angle)) translateX(var(--dist)) scale(0.2);
    opacity: 0;
  }
}

@keyframes steel-ring {
  from {
    transform: scale(0.9);
    opacity: 0.7;
  }
  to {
    transform: scale(1.3);
    opacity: 0;
  }
}

@keyframes steel-bounce {
  0% {
    transform: scale(1);
  }
  30% {
    transform: scale(1.05);
  }
  60% {
    transform: scale(1);
  }
  100% {
    transform: scale(1);
  }
}

@keyframes blast-ring {
  from {
    transform: scale(0.8);
    opacity: 0.9;
  }
  to {
    transform: scale(1.5);
    opacity: 0;
  }
}

@keyframes blast-bounce {
  0% {
    transform: scale(1);
  }
  30% {
    transform: scale(1.06);
  }
  60% {
    transform: scale(1);
  }
  100% {
    transform: scale(1);
  }
}

.effect-burst-enter-active,
.effect-burst-leave-active {
  transition: opacity 0.5s ease, transform 0.5s ease;
}
.effect-burst-enter-from,
.effect-burst-leave-to {
  opacity: 0;
  transform: translate(-50%, -40%) scale(0.9);
}
</style>
