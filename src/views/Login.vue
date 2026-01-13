<template>
  <div class="page">
    <el-card class="card">
      <template #header>
        <div class="title">掼蛋 - 登录</div>
      </template>

      <el-form :model="form" :rules="rules" ref="formRef" label-width="80px">
        <el-form-item label="账号" prop="username">
          <el-input v-model="form.username" autocomplete="username" />
        </el-form-item>

        <el-form-item label="密码" prop="password">
          <el-input
            v-model="form.password"
            type="password"
            show-password
            autocomplete="current-password"
          />
        </el-form-item>

        <el-form-item>
          <el-button type="primary" :loading="userStore.loggingIn" @click="onSubmit">
            登录
          </el-button>
        </el-form-item>
      </el-form>

      <el-alert
        v-if="errMsg"
        type="error"
        :closable="false"
        :title="errMsg"
        style="margin-top: 12px"
      />
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from "vue";
import { useRouter, useRoute } from "vue-router";
import type { FormInstance, FormRules } from "element-plus";
import { useUserStore } from "@/store/user.store";

const router = useRouter();
const route = useRoute();
const userStore = useUserStore();

const formRef = ref<FormInstance>();
const errMsg = ref("");

const form = reactive({
  username: "",
  password: "",
});

const rules: FormRules = {
  username: [{ required: true, message: "请输入账号", trigger: "blur" }],
  password: [{ required: true, message: "请输入密码", trigger: "blur" }],
};

async function onSubmit() {
  errMsg.value = "";
  await formRef.value?.validate(async (ok) => {
    if (!ok) return;
    try {
      await userStore.login(form);
      const redirect = (route.query.redirect as string) || "/lobby";
      router.replace(redirect);
    } catch (e: any) {
      errMsg.value = e?.response?.data?.message || e?.message || "登录失败";
    }
  });
}
</script>

<style scoped>
.page {
  height: 100%;
  display: grid;
  place-items: center;
  padding: 24px;
  box-sizing: border-box;
}
.card {
  width: 420px;
}
.title {
  font-weight: 700;
}
</style>
