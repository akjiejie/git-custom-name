<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const showPassword = ref(false)
const showConfirmPassword = ref(false)
const loading = ref(false)
const errorMessage = ref('')

const registerForm = ref({
  username: '',
  password: '',
  confirmPassword: '',
  name: '',
  email: '',
  phone: '',
  department: '',
})

const rules = {
  username: [
    (v: string) => !!v || '请输入用户名',
    (v: string) => v.length >= 3 || '用户名至少3个字符',
  ],
  password: [(v: string) => !!v || '请输入密码', (v: string) => v.length >= 6 || '密码至少6个字符'],
  confirmPassword: [
    (v: string) => !!v || '请确认密码',
    (v: string) => v === registerForm.value.password || '两次密码不一致',
  ],
  name: [(v: string) => !!v || '请输入姓名'],
  email: [
    (v: string) => !!v || '请输入邮箱',
    (v: string) => /.+@.+\..+/.test(v) || '邮箱格式不正确',
  ],
  phone: [
    (v: string) => !!v || '请输入电话',
    (v: string) => /^1[3-9]\d{9}$/.test(v) || '手机号格式不正确',
  ],
  department: [(v: string) => !!v || '请输入部门'],
}

const handleRegister = async () => {
  errorMessage.value = ''
  loading.value = true

  try {
    await authStore.register({
      username: registerForm.value.username,
      password: registerForm.value.password,
      name: registerForm.value.name,
      email: registerForm.value.email,
      phone: registerForm.value.phone,
      department: registerForm.value.department,
    })
    router.push('/login')
  } catch (error: any) {
    errorMessage.value = error.message || '注册失败，请稍后重试'
  } finally {
    loading.value = false
  }
}

const goToLogin = () => {
  router.push('/login')
}
</script>

<template>
  <v-container class="fill-height" fluid>
    <v-row class="align-center justify-center">
      <v-col cols="12" sm="10" md="8" lg="6">
        <v-card class="elevation-12">
          <v-card-title class="text-center pa-6">
            <div class="text-h4">光伏物料管理系统</div>
            <div class="text-subtitle-1 mt-2">用户注册</div>
          </v-card-title>

          <v-card-text>
            <v-form @submit.prevent="handleRegister">
              <v-row>
                <v-col cols="12" sm="6">
                  <v-text-field
                    v-model="registerForm.username"
                    label="用户名"
                    prepend-icon="mdi-account"
                    variant="outlined"
                    :rules="rules.username"
                    required
                  ></v-text-field>
                </v-col>

                <v-col cols="12" sm="6">
                  <v-text-field
                    v-model="registerForm.name"
                    label="姓名"
                    prepend-icon="mdi-account-circle"
                    variant="outlined"
                    :rules="rules.name"
                    required
                  ></v-text-field>
                </v-col>

                <v-col cols="12">
                  <v-text-field
                    v-model="registerForm.email"
                    label="邮箱"
                    prepend-icon="mdi-email"
                    variant="outlined"
                    :rules="rules.email"
                    required
                  ></v-text-field>
                </v-col>

                <v-col cols="12">
                  <v-text-field
                    v-model="registerForm.phone"
                    label="电话"
                    prepend-icon="mdi-phone"
                    variant="outlined"
                    :rules="rules.phone"
                    required
                  ></v-text-field>
                </v-col>

                <v-col cols="12">
                  <v-text-field
                    v-model="registerForm.department"
                    label="部门"
                    prepend-icon="mdi-office-building"
                    variant="outlined"
                    :rules="rules.department"
                    required
                  ></v-text-field>
                </v-col>

                <v-col cols="12" sm="6">
                  <v-text-field
                    v-model="registerForm.password"
                    label="密码"
                    prepend-icon="mdi-lock"
                    :type="showPassword ? 'text' : 'password'"
                    :append-inner-icon="showPassword ? 'mdi-eye' : 'mdi-eye-off'"
                    @click:append-inner="showPassword = !showPassword"
                    variant="outlined"
                    :rules="rules.password"
                    required
                  ></v-text-field>
                </v-col>

                <v-col cols="12" sm="6">
                  <v-text-field
                    v-model="registerForm.confirmPassword"
                    label="确认密码"
                    prepend-icon="mdi-lock-check"
                    :type="showConfirmPassword ? 'text' : 'password'"
                    :append-inner-icon="showConfirmPassword ? 'mdi-eye' : 'mdi-eye-off'"
                    @click:append-inner="showConfirmPassword = !showConfirmPassword"
                    variant="outlined"
                    :rules="rules.confirmPassword"
                    required
                  ></v-text-field>
                </v-col>
              </v-row>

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
                注册
              </v-btn>

              <div class="text-center">
                <span class="text-grey-darken-1">已有账号？</span>
                <v-btn variant="text" color="primary" @click="goToLogin"> 立即登录 </v-btn>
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
