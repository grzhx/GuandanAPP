<template>
  <div class="login-page">
   <!-- 背景：优先视频，失败回退图片 -->
<video
  v-if="useVideo"
  class="bg-video"
  autoplay
  muted
  loop
  playsinline
  preload="auto"
  @error="useVideo = false"
>
<source :src="bgVideoUrl" type="video/mp4" />
</video>

<div v-else class="bg-image" :style="{ backgroundImage: `url(${bgImageUrl})` }"></div>

   
    <div class="overlay"></div>

   
    <div class="particles">
      <span v-for="n in 10" :key="n" class="p"></span>
    </div>

    <!-- 右侧功能条（占位，后续可接音效/设置/公告） -->
    <div class="side-bar">
      <div class="side-item">音效</div>
      <div class="side-item">设置</div>
      <div class="side-item">公告</div>
    </div>

    <!-- 主体内容 -->
    <div class="content">
      <div class="brand">
        <div class="logo">掼蛋</div>
        <div class="sub">Guandan Online</div>
      </div>

      <div class="actions">
        <el-button class="btn btn-login" type="primary" size="large" @click="openLogin">
          用户登录
        </el-button>

        <el-button class="btn btn-register" size="large" @click="openRegister">
          用户注册
        </el-button>

       
      </div>
    </div>

    <!-- 登录弹窗 -->
    <el-dialog v-model="loginVisible" title="用户登录" width="420px" :append-to-body="true">
      <el-form :model="loginForm" :rules="loginRules" ref="loginRef" label-width="70px">
        <el-form-item label="账号" prop="username">
          <el-input v-model="loginForm.username" autocomplete="username" />
        </el-form-item>
        <el-form-item label="密码" prop="password">
          <el-input v-model="loginForm.password" type="password" show-password autocomplete="current-password" />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="loginVisible = false">取消</el-button>
        <el-button type="primary" :loading="userStore.loggingIn" @click="submitLogin">登录</el-button>
      </template>

     <el-alert
  v-if="registerErr"
  type="error"
  :closable="false"
  :title="registerErr"
  style="margin-top: 10px"
/>

    </el-dialog>

    <!-- 注册弹窗（占位：后端接口上线后改 submitRegister 即可） -->
    <el-dialog v-model="registerVisible" title="用户注册" width="460px" :append-to-body="true">
      <el-form :model="regForm" :rules="regRules" ref="regRef" label-width="90px">
        <el-form-item label="账号" prop="username">
          <el-input v-model="regForm.username" placeholder="请输入账号" />
        </el-form-item>
        <el-form-item label="密码" prop="password">
          <el-input v-model="regForm.password" type="password" show-password placeholder="请输入密码" />
        </el-form-item>
        <el-form-item label="确认密码" prop="confirm">
          <el-input v-model="regForm.confirm" type="password" show-password placeholder="请再次输入密码" />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="registerVisible = false">取消</el-button>
        <el-button type="primary" @click="submitRegister">注册</el-button>
      </template>

      <el-alert
  v-if="registerErr"
  type="error"
  :closable="false"
  :title="registerErr"
  style="margin-top: 10px"
/>

    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import bgImageUrl from "@/assets/login/bg.jpg?url";
import { computed, reactive, ref } from "vue";
import { useRouter, useRoute } from "vue-router";
import type { FormInstance, FormRules } from "element-plus";
import { ElMessage } from "element-plus";
import { useUserStore } from "@/store/user.store";
const registerErr = ref("");
function openRegister() {
  registerErr.value = "";
  registerVisible.value = true;
}


const bgVideoUrl = "";
const useVideo = ref(false);
// import bgVideoUrl from "@/assets/login/bg.mp4?url";
// 背景资源：你把文件放到 src/assets/login/ 下即可
// 如果没有 mp4，就删掉 bg.mp4 或保持为空，会自动走图片兜底
let bgVideo: string | null = null;
let bgImage: string | null = null;

try {
  bgVideo = new URL("../assets/login/bg.mp4", import.meta.url).href;
} catch {
  bgVideo = null;
}
try {
  bgImage = new URL("../assets/login/bg.jpg", import.meta.url).href;
} catch {
  bgImage = null;
}

const router = useRouter();
const route = useRoute();
const userStore = useUserStore();

const loginVisible = ref(false);
const registerVisible = ref(false);

function openLogin() {
  loginErr.value = "";
  loginVisible.value = true;
}


const loginRef = ref<FormInstance>();
const loginErr = ref("");
const loginForm = reactive({
  username: "",
  password: "",
});

const loginRules: FormRules = {
  username: [{ required: true, message: "请输入账号", trigger: "blur" }],
  password: [{ required: true, message: "请输入密码", trigger: "blur" }],
};

async function submitLogin() {
  loginErr.value = "";
  await loginRef.value?.validate(async (ok) => {
    if (!ok) return;
    try {
      await userStore.login(loginForm);
      loginVisible.value = false;
      const redirect = (route.query.redirect as string) || "/lobby";
      router.replace(redirect);
    } catch (e: any) {
      loginErr.value =
  e?.response?.data?.error ||
  e?.response?.data?.msg ||
  (typeof e?.response?.data === "string" ? e.response.data : "") ||
  e?.message ||
  "登录失败";

    }
  });
}

// 注册（占位）：后端上线后在这里改为 registerApi
const regRef = ref<FormInstance>();
const regForm = reactive({
  username: "",
  password: "",
  confirm: "",
});

const regRules: FormRules = {
  username: [{ required: true, message: "请输入账号", trigger: "blur" }],
  password: [{ required: true, message: "请输入密码", trigger: "blur" }],
  confirm: [
    { required: true, message: "请确认密码", trigger: "blur" },
    {
      validator: (_rule, value, cb) => {
        if (value !== regForm.password) cb(new Error("两次密码不一致"));
        else cb();
      },
      trigger: "blur",
    },
  ],
};

async function submitRegister() {
  registerErr.value = "";
  await regRef.value?.validate(async (ok) => {
    if (!ok) return;

    try {
      await userStore.register({
        username: regForm.username,
        password: regForm.password,
        confirmation: regForm.confirm, // ✅ 对齐后端
      });

      registerVisible.value = false;
      const redirect = (route.query.redirect as string) || "/lobby";
      router.replace(redirect);
    } catch (e: any) {
      registerErr.value =
        e?.response?.data?.error ||
        e?.response?.data?.msg ||
        (typeof e?.response?.data === "string" ? e.response.data : "") ||
        e?.message ||
        "注册失败";
    }
  });
}


</script>

<style scoped>
.login-page {
  position: relative;
  height: 100vh;
  overflow: hidden;
  background: #0b0f1a;
}

/* 背景层 */
.bg-video,
.bg-image {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* 图片兜底：做轻微 Ken Burns 动效（动态感） */
.bg-image {
  background-size: cover;
  background-position: center;
  animation: kenburns 12s ease-in-out infinite alternate;
}
@keyframes kenburns {
  0% { transform: scale(1) translateY(0); filter: saturate(1.05) brightness(0.95); }
  100% { transform: scale(1.08) translateY(-10px); filter: saturate(1.15) brightness(1); }
}

/* 遮罩：提高按钮可读性 */
.overlay {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(60% 60% at 50% 40%, rgba(0,0,0,0.25), rgba(0,0,0,0.65)),
    linear-gradient(to bottom, rgba(0,0,0,0.15), rgba(0,0,0,0.75));
}

/* 粒子装饰 */
.particles { position: absolute; inset: 0; pointer-events: none; }
.particles .p {
  position: absolute;
  width: 10px; height: 10px;
  border-radius: 999px;
  background: rgba(255,255,255,0.18);
  filter: blur(0.2px);
  animation: float 8s linear infinite;
}
.particles .p:nth-child(1){ left:10%; top:70%; animation-duration:10s; transform: scale(1.6); }
.particles .p:nth-child(2){ left:22%; top:30%; animation-duration:8s;  transform: scale(1.2); }
.particles .p:nth-child(3){ left:35%; top:55%; animation-duration:12s; transform: scale(2.0); }
.particles .p:nth-child(4){ left:50%; top:25%; animation-duration:9s;  transform: scale(1.1); }
.particles .p:nth-child(5){ left:65%; top:62%; animation-duration:11s; transform: scale(1.8); }
.particles .p:nth-child(6){ left:78%; top:35%; animation-duration:7s;  transform: scale(1.3); }
.particles .p:nth-child(7){ left:86%; top:68%; animation-duration:13s; transform: scale(2.2); }
.particles .p:nth-child(8){ left:92%; top:22%; animation-duration:9.5s;transform: scale(1.0); }
.particles .p:nth-child(9){ left:40%; top:80%; animation-duration:10.5s;transform: scale(1.5); }
.particles .p:nth-child(10){left:58%; top:78%; animation-duration:8.5s;transform: scale(1.4); }

@keyframes float {
  0%   { transform: translateY(0) scale(1); opacity: 0.2; }
  50%  { transform: translateY(-18px) scale(1.1); opacity: 0.35; }
  100% { transform: translateY(-38px) scale(1.2); opacity: 0.15; }
}

/* 右侧栏 */
.side-bar {
  position: absolute;
  right: 16px;
  top: 18%;
  display: flex;
  flex-direction: column;
  gap: 10px;
  z-index: 3;
}
.side-item {
  width: 54px;
  padding: 10px 6px;
  text-align: center;
  border-radius: 12px;
  background: rgba(255,255,255,0.18);
  border: 1px solid rgba(255,255,255,0.15);
  color: rgba(255,255,255,0.9);
  font-size: 12px;
  backdrop-filter: blur(10px);
}

/* 主体布局 */
.content {
  position: relative;
  z-index: 2;
  height: 100%;
  display: grid;
  place-items: center;
  padding: 24px;
  box-sizing: border-box;
}

.brand {
  text-align: center;
  color: #fff;
  margin-bottom: 18px;
}
.logo {
  font-size: 44px;
  font-weight: 900;
  letter-spacing: 2px;
  text-shadow: 0 12px 24px rgba(0,0,0,0.35);
}
.sub {
  margin-top: 6px;
  opacity: 0.85;
  letter-spacing: 2px;
}

.actions {
  width: min(520px, 92vw);
  display: flex;
  flex-direction: column;
  gap: 14px;
  align-items: center;
}

.btn {
  width: 320px;
  height: 52px;
  border-radius: 999px;
  font-weight: 800;
  letter-spacing: 1px;
  box-shadow: 0 12px 22px rgba(0,0,0,0.25);
}

.btn-login :deep(.el-button) {
  border-radius: 999px;
}

.btn-register {
  background: rgba(255,255,255,0.20);
  border: 1px solid rgba(255,255,255,0.25);
  color: rgba(255,255,255,0.92);
}

.tips {
  margin-top: 8px;
  font-size: 12px;
  color: rgba(255,255,255,0.78);
  text-align: center;
}
.link {
  text-decoration: underline;
  cursor: pointer;
}
</style>
