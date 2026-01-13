// src/store/user.store.ts
import { defineStore } from "pinia";
import { clearToken, getToken, setToken } from "@/utils/storage";
import { loginApi, type LoginRequest } from "@/api/auth.api";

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
        this.token = data.token;
        setToken(data.token);

        // 有些后端不返回 user，这里兼容一下
        if (data.user) {
          this.user = data.user;
        } else {
          this.user = { username: payload.username };
        }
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
