// src/store/user.store.ts
import { loginApi, registerApi, type LoginRequest, type RegisterRequest } from "@/api/auth.api";
import { defineStore } from "pinia";
import { clearToken, getToken, setToken } from "@/utils/storage";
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
async register(payload: RegisterRequest) {
  // 这里复用 loggingIn 也行，你也可以加一个 registering 字段
  this.loggingIn = true;
  try {
    const data = await registerApi(payload);

    // ✅ 注册成功后直接登录
    this.token = data.username;
    setToken(data.username);

    this.user = { username: data.username };
  } finally {
    this.loggingIn = false;
  }
},

   async login(payload: LoginRequest) {
  this.loggingIn = true;
  try {
    const data = await loginApi(payload);

    // ✅ 后端不发 token：用 username 当作本地 token（仅用于前端登录态/路由守卫）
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
