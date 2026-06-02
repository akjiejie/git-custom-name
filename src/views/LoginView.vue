<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const showPassword = ref(false)
const loading = ref(false)
const errorMessage = ref('')

const loginForm = ref({
  username: '',
  password: '',
})

const rules = {
  username: [(v: string) => !!v || '请输入用户名'],
  password: [(v: string) => !!v || '请输入密码'],
}

const handleLogin = async () => {
  errorMessage.value = ''
  loading.value = true

  try {
    await authStore.login(loginForm.value.username, loginForm.value.password)
    router.push('/')
  } catch (error: any) {
    errorMessage.value = error.message || '登录失败，请检查用户名和密码'
  } finally {
    loading.value = false
  }
}

const goToRegister = () => {
  router.push('/register')
}
</script>

<template>
  <v-container class="fill-height" fluid>
    <v-row class="align-center justify-center">
      <v-col cols="12" sm="8" md="6" lg="4">
        <v-card class="elevation-12">
          <v-card-title class="text-center pa-6">
            <div class="text-h4">光伏物料管理系统</div>
            <div class="text-subtitle-1 mt-2">用户登录</div>
          </v-card-title>

          <v-card-text>
            <v-form @submit.prevent="handleLogin">
              <v-text-field
                v-model="loginForm.username"
                label="用户名"
                prepend-icon="mdi-account"
                variant="outlined"
                :rules="rules.username"
                required
              ></v-text-field>

              <v-text-field
                v-model="loginForm.password"
                label="密码"
                prepend-icon="mdi-lock"
                :type="showPassword ? 'text' : 'password'"
                :append-inner-icon="showPassword ? 'mdi-eye' : 'mdi-eye-off'"
                @click:append-inner="showPassword = !showPassword"
                variant="outlined"
                :rules="rules.password"
                required
              ></v-text-field>

              <v-alert v-if="errorMessage" type="error" density="compact" class="mb-4">
                {{ errorMessage }}
              </v-alert>

              <v-btn
                type="submit"
                color="primary"
                size="large"
                block
                :loading="loading"
                class="mb-4"
              >
                登录
              </v-btn>

              <div class="text-center">
                <span class="text-grey-darken-1">还没有账号？</span>
                <v-btn variant="text" color="primary" @click="goToRegister"> 立即注册 </v-btn>
              </div>
            </v-form>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>

<style scoped>
.fill-height {
  min-height: 100vh;
  background-image: url('/backgroud.png');
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
}
</style>
