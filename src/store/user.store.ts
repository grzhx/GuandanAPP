// src/store/user.store.ts
import { defineStore } from "pinia";
import { clearToken, getToken, setToken } from "@/utils/storage";
import { loginApi, registerApi, type LoginRequest, type RegisterRequest } from "@/api/auth.api";

export interface UserInfo {
  id?: string | number;
  username?: string;
  nickname?: string;
}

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
    },

    async login(payload: LoginRequest) {
      this.loggingIn = true;
      try {
        const data = await loginApi(payload);

        // ✅ 后端不发 token：用 username 当本地 token（仅前端使用）
        this.token = data.username;
        setToken(data.username);

        this.user = { username: data.username };
      } finally {
        this.loggingIn = false;
      }
    },

    async register(payload: RegisterRequest) {
      this.loggingIn = true;
      try {
        const data = await registerApi(payload);

        // ✅ 注册成功后直接视为登录
        this.token = data.username;
        setToken(data.username);

        this.user = { username: data.username };
      } finally {
        this.loggingIn = false;
      }
    },

    logout() {
      this.token = "";
      this.user = {};
      clearToken();
    },
  },
});
