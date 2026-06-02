<template>
  <v-container fluid>
    <v-card>
      <v-card-title class="d-flex justify-space-between align-center">
        <h2 class="mb-0">通知管理</h2>

        <v-btn color="primary" @click="showCreateDialog = true">
          <v-icon left>mdi-plus</v-icon>
          发送通知
        </v-btn>
      </v-card-title>

      <v-tabs v-model="activeTab" class="elevation-1">
        <v-tab>通知</v-tab>
        <v-tab v-if="false">我发出的通知</v-tab>
      </v-tabs>

      <v-tabs-items v-model="activeTab">
        <!-- 我收到的通知 -->
        <v-tab-item>
          <v-list>
            <v-list-item
              v-for="notification in receivedNotifications"
              :key="notification.id"
              :class="{ 'bg-blue-50': notification.status === 'UNREAD' }"
              @click="markAsRead(notification.id)"
            >
              <v-list-item-avatar>
                <v-icon :color="notification.status === 'UNREAD' ? 'primary' : 'grey'">
                  {{ notification.status === 'UNREAD' ? 'mdi-bell' : 'mdi-bell-outline' }}
                </v-icon>
              </v-list-item-avatar>
              <v-list-item-content>
                <v-list-item-title>{{ notification.title }}</v-list-item-title>
                <v-list-item-subtitle>{{ notification.content }}</v-list-item-subtitle>
                <v-list-item-subtitle class="text-caption text-grey">
                  来自: {{ getSenderName(notification.senderId) }} |
                  {{ formatDate(notification.createdAt) }}
                </v-list-item-subtitle>
              </v-list-item-content>
            </v-list-item>
          </v-list>
          <v-alert v-if="receivedNotifications.length === 0" type="info" border="left" color="info">
            暂无收到的通知
          </v-alert>
        </v-tab-item>

        <!-- 我发出的通知 -->
        <v-tab-item>
          <v-list>
            <v-list-item v-for="notification in sentNotifications" :key="notification.id">
              <v-list-item-avatar>
                <v-icon color="secondary">mdi-send</v-icon>
              </v-list-item-avatar>
              <v-list-item-content>
                <v-list-item-title>{{ notification.title }}</v-list-item-title>
                <v-list-item-subtitle>{{ notification.content }}</v-list-item-subtitle>
                <v-list-item-subtitle class="text-caption text-grey">
                  发送给: {{ getReceiverName(notification.receiverId) }} |
                  {{ formatDate(notification.createdAt) }}
                </v-list-item-subtitle>
                <v-list-item-subtitle
                  class="text-caption"
                  :class="notification.status === 'UNREAD' ? 'text-blue' : 'text-grey'"
                >
                  状态: {{ notification.status === 'UNREAD' ? '未读' : '已读' }}
                </v-list-item-subtitle>
              </v-list-item-content>
              <v-list-item-action>
                <v-btn
                  icon
                  @click.stop="deleteNotification(notification.id)"
                  :disabled="notification.status === 'READ'"
                  :title="notification.status === 'READ' ? '消息已读不可删除' : '删除通知'"
                >
                  <v-icon :color="notification.status === 'READ' ? 'grey' : 'red'"
                    >mdi-delete</v-icon
                  >
                </v-btn>
              </v-list-item-action>
            </v-list-item>
          </v-list>
          <v-alert v-if="sentNotifications.length === 0" type="info" border="left" color="info">
            暂无发出的通知
          </v-alert>
        </v-tab-item>
      </v-tabs-items>
    </v-card>

    <!-- 创建通知对话框 -->
    <v-dialog v-model="showCreateDialog" max-width="500px">
      <v-card>
        <v-card-title>发送通知</v-card-title>
        <v-card-text>
          <v-form @submit.prevent="createNotification">
            <v-select
              v-model="newNotification.receiverId"
              :items="users"
              item-title="username"
              item-value="id"
              label="接收人"
              required
            ></v-select>
            <v-text-field
              v-model="newNotification.title"
              label="标题"
              required
              maxlength="200"
            ></v-text-field>
            <v-textarea v-model="newNotification.content" label="内容" required></v-textarea>
            <v-select
              v-model="newNotification.type"
              :items="notificationTypes"
              item-title="title"
              item-value="value"
              label="类型"
              required
            ></v-select>
          </v-form>
        </v-card-text>
        <v-card-actions>
          <v-btn @click="showCreateDialog = false">取消</v-btn>
          <v-btn color="primary" @click="createNotification">发送</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import notificationService, { type CreateNotificationRequest } from '../services/notification'
import { userApi } from '../services/user'

const activeTab = ref(0)
const showCreateDialog = ref(false)
const receivedNotifications = ref<any[]>([])
const sentNotifications = ref<any[]>([])
const users = ref<any[]>([])
const notificationTypes = [
  { value: 'SYSTEM', title: '系统通知' },
  { value: 'TASK', title: '任务通知' },
  { value: 'MESSAGE', title: '消息通知' },
]

const newNotification = ref<CreateNotificationRequest>({
  receiverId: 0,
  title: '',
  content: '',
  type: 'SYSTEM',
})

const loadNotifications = async () => {
  console.log('开始加载通知数据...')

  try {
    const receivedResponse = await notificationService.getReceivedNotifications()
    console.log('收到的通知响应:', receivedResponse)
    console.log('收到的通知数据:', receivedResponse.data)
    receivedNotifications.value = receivedResponse.data || []
    console.log('收到的通知数组长度:', receivedNotifications.value.length)
  } catch (error) {
    console.error('加载收到的通知失败:', error)
    receivedNotifications.value = []
  }

  try {
    const sentResponse = await notificationService.getSentNotifications()
    console.log('发出的通知响应:', sentResponse)
    console.log('发出的通知数据:', sentResponse.data)
    sentNotifications.value = sentResponse.data || []
    console.log('发出的通知数组长度:', sentNotifications.value.length)
  } catch (error) {
    console.error('加载发出的通知失败:', error)
    sentNotifications.value = []
  }

  console.log('通知加载完成')
  console.log('最终收到的通知:', receivedNotifications.value)
  console.log('最终发出的通知:', sentNotifications.value)
}

const loadUsers = async () => {
  try {
    const response = await userApi.getUsers()
    users.value = response.data?.data || []
  } catch (error) {
    console.error('加载用户失败:', error)
    users.value = []
  }
}

const createNotification = async () => {
  try {
    await notificationService.createNotification(newNotification.value)
    showCreateDialog.value = false
    // 重置表单
    newNotification.value = {
      receiverId: 0,
      title: '',
      content: '',
      type: 'SYSTEM',
    }
    // 重新加载通知
    loadNotifications()
  } catch (error) {
    console.error('发送通知失败:', error)
  }
}

const markAsRead = async (id: number) => {
  try {
    await notificationService.markAsRead(id)
    // 重新加载通知
    loadNotifications()
  } catch (error) {
    console.error('标记已读失败:', error)
  }
}

const deleteNotification = async (id: number) => {
  try {
    // 找到对应的通知
    const notification = sentNotifications.value.find((n) => n.id === id)
    if (notification?.status === 'READ') {
      // 如果通知已读，显示提示
      alert('消息已读不可删除')
      return
    }
    await notificationService.deleteNotification(id)
    // 重新加载通知
    loadNotifications()
  } catch (error) {
    console.error('删除通知失败:', error)
  }
}

const getSenderName = (senderId: number) => {
  const user = users.value.find((u) => u.id === senderId)
  return user ? user.username : '未知用户'
}

const getReceiverName = (receiverId: number) => {
  const user = users.value.find((u) => u.id === receiverId)
  return user ? user.username : '未知用户'
}

const formatDate = (dateString: string) => {
  const date = new Date(dateString)
  return date.toLocaleString('zh-CN')
}

onMounted(() => {
  loadUsers()
  loadNotifications()
})
</script>

<style scoped>
.bg-blue-50 {
  background-color: #f0f9ff;
}
.text-blue {
  color: #3b82f6;
}
</style>
