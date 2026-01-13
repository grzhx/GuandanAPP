// src/main.ts
import { setupWsHandlers } from "@/ws/handlers";
import { wsClient } from "@/ws";
import { createApp } from "vue";
import { createPinia } from "pinia";
import ElementPlus from "element-plus";
import "element-plus/dist/index.css";
import { useUserStore } from "@/store/user.store";
import App from "./App.vue";
import { router } from "./router";
import { setupRouterGuards } from "./router/guards";
import { setupHttpInterceptors } from "./api/http";

const app = createApp(App);

app.use(createPinia());
app.use(router);
app.use(ElementPlus);
setupWsHandlers(wsClient);
// 路由守卫
setupRouterGuards(router);

// HTTP 401 处理（先做最小可用：跳转登录）
// (已替换)
setupHttpInterceptors({
  onUnauthorized: () => {
    const userStore = useUserStore();
    userStore.logout();
    router.replace("/login");
  },
});

app.mount("#app");
