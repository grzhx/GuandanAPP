// 统一的游戏音效工具
// 使用方式：playGameSound("select") / playGameSound("play") 等

export type GameSoundType = "select" | "play" | "pass" | "hint" | "error";

const audioCache: Partial<Record<GameSoundType, HTMLAudioElement>> = {};

// 音效音量（0.0-1.0），默认 0.7
let soundEffectVolume = 0.7;

function getAudio(type: GameSoundType): HTMLAudioElement | null {
  if (audioCache[type]) return audioCache[type]!;

  let src = "";
  switch (type) {
    case "select":
      src = "/audio/select.mp3";
      break;
    case "play":
      src = "/audio/play.mp3";
      break;
    case "pass":
      src = "/audio/pass.mp3";
      break;
    case "hint":
      src = "/audio/hint.mp3";
      break;
    case "error":
      src = "/audio/error.mp3";
      break;
    default:
      return null;
  }

  const audio = new Audio(src);
  audio.volume = soundEffectVolume;
  audioCache[type] = audio;
  return audio;
}

export function playGameSound(type: GameSoundType) {
  const audio = getAudio(type);
  if (!audio) return;

  try {
    // 更新音量（支持动态调整）
    audio.volume = soundEffectVolume;
    // 允许快速重复触发：从头播放
    audio.currentTime = 0;
    void audio.play();
  } catch (err) {
    // 某些浏览器在未交互时可能拦截，这里静默失败即可
    // console.warn("play sound failed:", err);
  }
}

// 设置音效音量（0.0-1.0）
export function setSoundEffectVolume(volume: number) {
  soundEffectVolume = Math.max(0, Math.min(1, volume));
  // 更新所有已缓存的音频音量
  Object.values(audioCache).forEach((audio) => {
    if (audio) audio.volume = soundEffectVolume;
  });
}

// 获取当前音效音量
export function getSoundEffectVolume() {
  return soundEffectVolume;
}

