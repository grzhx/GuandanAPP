// src/router/index.ts
import { createRouter, createWebHistory, RouteRecordRaw } from "vue-router";

const routes: RouteRecordRaw[] = [
  { path: "/", redirect: "/lobby" },

  {
    path: "/login",
    name: "Login",
    component: () => import("@/views/Login.vue"),
  },
  {
    path: "/lobby",
    name: "Lobby",
    component: () => import("@/views/Lobby.vue"),
  },
  {
    path: "/game/:roomId?",
    name: "Game",
    component: () => import("@/views/GameBoard.vue"),
    props: true,
  },

  { path: "/:pathMatch(.*)*", redirect: "/lobby" },
];

export const router = createRouter({
  history: createWebHistory(),
  routes,
});
