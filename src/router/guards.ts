// src/router/guards.ts
import type { Router } from "vue-router";
import { getToken } from "@/utils/storage";

export function setupRouterGuards(router: Router) {
  router.beforeEach((to) => {
    const token = getToken();
    const isAuthed = !!token;

    if (to.path === "/login" && isAuthed) {
      return "/lobby";
    }

    // 需要登录才能访问的页面（除 login 外都需要）
    if (to.path !== "/login" && !isAuthed) {
      return { path: "/login", query: { redirect: to.fullPath } };
    }

    return true;
  });
}
