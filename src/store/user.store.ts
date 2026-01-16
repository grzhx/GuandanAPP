// src/store/user.store.ts
import { defineStore } from "pinia";
import { clearToken, getToken, setToken } from "@/utils/storage";
import { loginApi, registerApi, type LoginRequest, type RegisterRequest } from "@/api/auth.api";

export interface UserInfo {
  id?: string | number;
  username?: string;
  nickname?: string;
  avatar?: string;
}

const NICKNAME_KEY = "gd.nickname";
const AVATAR_KEY = "gd.avatar";
const AUTH_MODE_KEY = "gd.auth_mode"; // mock | real

export const useUserStore = defineStore("user", {
  state: () => ({
    token: getToken(),
    user: {} as UserInfo,
    loggingIn: false,
  }),
  getters: {
    isAuthed: (s) => !!s.token,
    displayName: (s) => s.user.nickname || s.user.username || "玩家",
  },
  actions: {
    loadFromStorage() {
      this.token = getToken();
      const nickname = localStorage.getItem(NICKNAME_KEY) || "";
      const avatar = localStorage.getItem(AVATAR_KEY) || "";
      if (nickname) this.user.nickname = nickname;
      if (avatar) this.user.avatar = avatar;

      // 仅使用真实模式，不再切换 mock
      localStorage.setItem(AUTH_MODE_KEY, "real");
    },

    async login(payload: LoginRequest) {
      this.loggingIn = true;
      try {
        const data = await loginApi(payload);
        this.token = data.username;
        setToken(data.username);
        localStorage.setItem(AUTH_MODE_KEY, "real");

        const savedNick = localStorage.getItem(NICKNAME_KEY);
        const savedAvatar = localStorage.getItem(AVATAR_KEY);
        this.user = { username: data.username };
        if (savedNick) this.user.nickname = savedNick;
        if (savedAvatar) this.user.avatar = savedAvatar;
      } catch (err) {
        clearToken();
        this.token = "";
        this.user = {};
        throw err;
      } finally {
        this.loggingIn = false;
      }
    },

    async register(payload: RegisterRequest) {
      this.loggingIn = true;
      try {
        const data = await registerApi(payload);
        // 注册成功直接视为登录
        this.token = data.username;
        setToken(data.username);
        localStorage.setItem(AUTH_MODE_KEY, "real");

        const savedNick = localStorage.getItem(NICKNAME_KEY);
        const savedAvatar = localStorage.getItem(AVATAR_KEY);
        this.user = { username: data.username };
        if (savedNick) this.user.nickname = savedNick;
        if (savedAvatar) this.user.avatar = savedAvatar;
      } catch (err) {
        clearToken();
        this.token = "";
        this.user = {};
        throw err;
      } finally {
        this.loggingIn = false;
      }
    },

  logout() {
    this.token = "";
    this.user = {};
    clearToken();
    localStorage.removeItem(AUTH_MODE_KEY);
  },

    setNickname(nickname: string) {
      this.user = { ...this.user, nickname: nickname || undefined };
      if (nickname) localStorage.setItem(NICKNAME_KEY, nickname);
      else localStorage.removeItem(NICKNAME_KEY);
    },

    setAvatar(avatar?: string) {
      this.user = { ...this.user, avatar: avatar || undefined };
      if (avatar) localStorage.setItem(AVATAR_KEY, avatar);
      else localStorage.removeItem(AVATAR_KEY);
    },
  },
});
