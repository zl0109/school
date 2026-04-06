<template>
  <div class="chat-container">
    <div class="chat-sidebar">
      <div class="sidebar-header">
        <el-input v-model="searchKey" placeholder="搜索联系人..." prefix-icon="Search" clearable />
      </div>

      <el-scrollbar class="contact-list">
        <div class="group-title" v-if="sortedGroups.length > 0">我的班级群</div>
        <div
            v-for="group in sortedGroups"
            :key="group.id"
            :class="['contact-item', activeChat?.id === group.id ? 'active' : '']"
            @click="selectChat(group)"
        >
          <div class="avatar group-avatar">群</div>
          <div class="contact-info">
            <div class="contact-name">
              {{ group.name }}
              <span class="member-count" v-if="group.memberCount">({{ group.memberCount }}人)</span>
            </div>
          </div>
        </div>

        <div class="group-title" style="margin-top: 15px;" v-if="users.length > 0">👤 私聊联系人</div>
        <div
            v-for="user in filteredUsers"
            :key="user.id"
            :class="['contact-item', activeChat?.id === user.id ? 'active' : '']"
            @click="selectChat(user)"
        >
          <el-badge :value="getUnreadCount(user)" :hidden="getUnreadCount(user) === 0" class="badge-item">
            <div class="avatar user-avatar">{{ user.name.charAt(0) }}</div>
          </el-badge>

          <div class="contact-info">
            <div class="contact-name">{{ user.name }}</div>
          </div>
        </div>
      </el-scrollbar>
    </div>

    <div class="chat-main" v-if="activeChat">
      <el-scrollbar class="message-area" ref="scrollbarRef">
        <div class="message-list">
          <div
              v-for="(msg, index) in currentChatMessages"
              :key="index"
              :class="['message-wrapper', msg.senderId === myUniqueId ? 'is-me' : 'is-other']"
          >
            <div class="avatar msg-avatar" v-if="msg.senderId !== myUniqueId">
              {{ (msg.senderName || msg.sender || '某').charAt(0) }}
            </div>

            <div class="message-content" style="display: flex; align-items: flex-end;">

              <span
                  v-if="msg.senderId === myUniqueId && msg.chatType === 'PRIVATE'"
                  class="read-status"
                  :class="{'is-read': msg.isRead === 1 || msg.isRead === '1'}"
              >
                {{ (msg.isRead === 1 || msg.isRead === '1') ? '已读' : '未读' }}
              </span>

              <div>
                <div class="sender-name" v-if="msg.senderId !== myUniqueId">{{ msg.senderName || msg.sender }}</div>
                <div class="bubble" v-if="!msg.msgType || msg.msgType === 'TEXT'">{{ msg.content }}</div>

                <div v-else style="margin-top: 5px;">
                  <el-image
                      :src="msg.content"
                      :preview-src-list="[msg.content]"
                      style="max-width: 200px; border-radius: 8px; cursor: pointer; border: 1px solid #ebeef5;"
                  />
                </div>
              </div>
            </div>

            <div class="avatar msg-avatar me" v-if="msg.senderId === myUniqueId">
              {{ (currentUser.userName || '我').charAt(0) }}
            </div>
          </div>
        </div>
      </el-scrollbar>

      <div class="chat-footer">
        <el-input
            v-model="inputText"
            type="textarea"
            :rows="4"
            placeholder="请输入消息... "
            resize="none"
            @keydown.enter.prevent="sendMessage"
        />

        <div class="action-bar">
          <span class="tip">按 Enter 键快速发送文字</span>

          <el-upload
              action="http://localhost:8080/file/upload"
              :show-file-list="false"
              :on-success="handleImageSuccess"
              accept="image/*"
              style="margin-right: 15px;"
          >
            <el-button type="success" plain>发送图片</el-button>
          </el-upload>

          <el-button type="primary" @click="sendMessage">发送消息</el-button>
        </div>
      </div>

    </div>

    <div class="chat-main empty-state" v-else>
      <div class="empty-icon">💬</div>
      <p>请在左侧选择一个群聊或联系人开始交流</p>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, onUnmounted, computed, nextTick } from 'vue'
import axios from 'axios'
import { ElMessage } from 'element-plus'

const currentUser = JSON.parse(localStorage.getItem('user') || '{}')

//修复路由血案：班主任的通信底层身份依然是教师，必须强制归一化为 'teacher'
const chatRole = currentUser.role === 'headmaster' ? 'teacher' : currentUser.role
// 生成唯一的通信证
const myUniqueId = `${chatRole}_${currentUser.userId}`

const searchKey = ref('')
const groups = ref([])
const users = ref([])
const activeChat = ref(null)
const messages = ref([])
const inputText = ref('')
let ws = null

const scrollbarRef = ref(null)

//新增：计算某个联系人发给我，但我还没看的消息数量
const getUnreadCount = (user) => {
  return messages.value.filter(m => m.chatType === 'PRIVATE' && m.senderId === user.id && m.targetId === myUniqueId && (m.isRead === 0 || m.isRead === '0')).length
}

//获取通讯录 (调用我们刚写的后端智能接口)
const loadContacts = async () => {
  try {
    const res = await axios.get(`http://localhost:8080/chat/contacts?role=${currentUser.role}&userId=${currentUser.userId}`)
    groups.value = res.data.groups || []

    // 过滤掉自己，不能自己跟自己私聊
    const allUsers = res.data.users || []
    users.value = allUsers.filter(u => u.id !== myUniqueId)

    // 默认选中第一个群聊
    if (groups.value.length > 0) {
      activeChat.value = groups.value[0]
    }
  } catch (error) {
    ElMessage.error('加载通讯录失败')
  }
}

// 获取历史聊天记录
const loadHistory = async () => {
  try {
    const res = await axios.get('http://localhost:8080/chat/history')
    // 将数据库传来的 sender 统一映射为前端需要的 senderName
    messages.value = res.data.map(m => ({
      ...m,
      senderName: m.sender || '未知' // 如果没有 senderName，就用 sender
    }))
    scrollToBottom()
  } catch (error) {
    console.error('加载历史记录失败', error)
  }
}

//核心过滤逻辑：从成千上万条总记录中，只挑出属于当前聊天窗口的消息
const currentChatMessages = computed(() => {
  if (!activeChat.value) return []

  return messages.value.filter(msg => {
    if (activeChat.value.type === 'GROUP') {
      // 过滤群聊：类型必须是GROUP，且目标ID必须是当前群ID
      return msg.chatType === 'GROUP' && msg.targetId === String(activeChat.value.id)
    } else {
      // 过滤私聊：必须是我发给他的，或者他发给我的
      const isMeToTarget = msg.senderId === myUniqueId && msg.targetId === String(activeChat.value.id)
      const isTargetToMe = msg.senderId === String(activeChat.value.id) && msg.targetId === myUniqueId
      return msg.chatType === 'PRIVATE' && (isMeToTarget || isTargetToMe)
    }
  })
})

//群聊智能置顶
const sortedGroups = computed(() => {
  const list = [...groups.value]
  list.forEach(g => {
    let lastIndex = -1
    // 倒序遍历消息库，找到最后一条属于这个群的消息
    for (let i = messages.value.length - 1; i >= 0; i--) {
      const m = messages.value[i]
      if (m.chatType === 'GROUP' && m.targetId === String(g.id)) {
        lastIndex = i
        break
      }
    }
    g.lastMsgIndex = lastIndex // 记录位置索引
  })
  // 按索引降序排列 (新消息索引大，排在前面；没聊过天的 lastIndex 是 -1，沉在底端)
  list.sort((a, b) => b.lastMsgIndex - a.lastMsgIndex)
  return list
})

//私聊联系人智能置顶 & 搜索过滤
const filteredUsers = computed(() => {
  const list = [...users.value]
  list.forEach(u => {
    let lastIndex = -1
    // 倒序遍历消息库，找到最后一条属于我和他之间的私聊消息
    for (let i = messages.value.length - 1; i >= 0; i--) {
      const m = messages.value[i]
      if (m.chatType === 'PRIVATE' &&
          ((m.senderId === myUniqueId && m.targetId === u.id) ||
              (m.senderId === u.id && m.targetId === myUniqueId))) {
        lastIndex = i
        break
      }
    }
    u.lastMsgIndex = lastIndex
  })

  // 按索引降序排列 (越晚聊天的人，排得越靠上)
  list.sort((a, b) => b.lastMsgIndex - a.lastMsgIndex)

  // 排序完成后，再应用顶部的搜索过滤
  if (searchKey.value) {
    return list.filter(u => u.name.includes(searchKey.value))
  }
  return list
})

//点开联系人时，如果有未读，瞬间发回执并消灭小红点
const selectChat = (chat) => {
  activeChat.value = chat
  scrollToBottom()

  if (chat.type === 'PRIVATE' && getUnreadCount(chat) > 0) {
    // 前端本地立马标记为已读
    messages.value.forEach(m => {
      if (m.senderId === chat.id && m.targetId === myUniqueId) m.isRead = 1
    })
    // 悄悄给后端和原发送人发一个“已读回执”
    if (ws) {
      ws.send(JSON.stringify({ type: 'READ_ACK', targetId: chat.id, senderId: myUniqueId }))
    }
  }
}

// 初始化高级 WebSocket 路由器
// 收到新消息或回执时的最强处理
const initWebSocket = () => {
  if (!myUniqueId) return
  ws = new WebSocket(`ws://localhost:8080/chat/${myUniqueId}`)

  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data)

    // 如果收到的是隐形的“已读回执”
    if (msg.type === 'READ_ACK') {
      messages.value.forEach(m => {
        // 如果是我发给对方的，且对方是这次点开回执的人，通通变成已读！
        if (m.senderId === myUniqueId && m.targetId === msg.senderId) {
          m.isRead = 1
        }
      })
      return // 不渲染这条隐形消息
    }

    // 如果收到的是正常的聊天消息
    // 如果对方给我发消息，而我正好停留在跟他的聊天窗口里：直接秒读！
    if (msg.chatType === 'PRIVATE' && activeChat.value && activeChat.value.id === msg.senderId) {
      msg.isRead = 1
      ws.send(JSON.stringify({ type: 'READ_ACK', targetId: msg.senderId, senderId: myUniqueId }))
    } else {
      msg.isRead = parseInt(msg.isRead || 0)
    }

    messages.value.push(msg)
    scrollToBottom()
  }
}

//发消息时，打上初始标记
const sendMessage = () => {
  if (!inputText.value.trim() || !activeChat.value) return
  const payload = {
    type: 'CHAT',
    chatType: activeChat.value.type,
    targetId: String(activeChat.value.id),
    senderId: myUniqueId,
    senderName: currentUser.userName,
    content: inputText.value,
    msgType: 'TEXT', //这里明确说明是发文字
    isRead: 0
  }
  ws.send(JSON.stringify(payload))
  inputText.value = ''
}

// 新增：图片传到服务器成功后，拿到 URL，伪装成一条消息发送出去！
const handleImageSuccess = (res) => {
  if (res.code === 200 && activeChat.value) {
    const payload = {
      type: 'CHAT',
      chatType: activeChat.value.type,
      targetId: String(activeChat.value.id),
      senderId: myUniqueId,
      senderName: currentUser.userName,
      content: res.url, // 这里的内容变成了服务器发回来的图片网络地址
      msgType: 'IMAGE', //这里明确说明是发图片
      isRead: 0
    }
    ws.send(JSON.stringify(payload))
  } else {
    ElMessage.error('图片上传失败')
  }
}

const scrollToBottom = () => {
  nextTick(() => {
    const scrollWrap = scrollbarRef.value?.wrapRef
    if (scrollWrap) {
      scrollWrap.scrollTop = scrollWrap.scrollHeight
    }
  })
}

onMounted(async () => {
  await loadContacts()
  await loadHistory()
  initWebSocket()
})

onUnmounted(() => {
  if (ws) ws.close()
})
</script>

<style scoped>
/* 整个聊天容器：充满卡片 */
.chat-container {
  display: flex;
  height: calc(100vh - 120px);
  background-color: #fff;
  border-radius: 8px;
  box-shadow: 0 2px 12px 0 rgba(0,0,0,0.1);
  overflow: hidden;
}

/* 左侧通讯录面板 */
.chat-sidebar {
  width: 260px;
  background-color: #f5f7fa;
  border-right: 1px solid #e4e7ed;
  display: flex;
  flex-direction: column;
}

.sidebar-header {
  padding: 15px;
  background-color: #f5f7fa;
  border-bottom: 1px solid #e4e7ed;
}

.contact-list {
  flex: 1;
}

.group-title {
  font-size: 13px;
  color: #909399;
  padding: 10px 15px 5px;
}

.contact-item {
  display: flex;
  align-items: center;
  padding: 12px 15px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.contact-item:hover {
  background-color: #ebeef5;
}

.contact-item.active {
  background-color: #e6f1fc;
}

.avatar {
  width: 40px;
  height: 40px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-weight: bold;
  font-size: 16px;
  flex-shrink: 0;
}

.group-avatar { background-color: #409EFF; }
.user-avatar { background-color: #67C23A; }
.msg-avatar { background-color: #909399; width: 36px; height: 36px; border-radius: 4px; }
.msg-avatar.me { background-color: #409EFF; }

.contact-info {
  margin-left: 12px;
  flex: 1;
  overflow: hidden;
}

.contact-name {
  font-size: 14px;
  color: #303133;
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: hidden;
}

/* 右侧主聊天区 */
.chat-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  background-color: #f5f5f5;
}

.empty-state {
  align-items: center;
  justify-content: center;
  color: #909399;
}
.empty-icon { font-size: 50px; margin-bottom: 20px; }

.chat-header {
  height: 60px;
  padding: 0 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background-color: #f5f5f5;
  border-bottom: 1px solid #e4e7ed;
  font-size: 18px;
  font-weight: bold;
}

/* 聊天气泡区域 */
.message-area {
  flex: 1;
  padding: 20px;
}

.message-wrapper {
  display: flex;
  margin-bottom: 20px;
  align-items: flex-start;
}

.message-wrapper.is-me {
  justify-content: flex-end;
}

.message-content {
  max-width: 60%;
  margin: 0 15px;
}

.sender-name {
  font-size: 12px;
  color: #909399;
  margin-bottom: 4px;
}

.is-me .sender-name {
  text-align: right;
}

.bubble {
  padding: 10px 15px;
  border-radius: 8px;
  font-size: 14px;
  line-height: 1.5;
  word-break: break-all;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
}

.is-other .bubble {
  background-color: #fff;
  color: #333;
  border-top-left-radius: 0;
}

.is-me .bubble {
  background-color: #95ec69;
  color: #333;
  border-top-right-radius: 0;
}

/* 底部输入区 */
.chat-footer {
  height: 160px;
  background-color: #fff;
  border-top: 1px solid #e4e7ed;
  padding: 10px 20px;
  display: flex;
  flex-direction: column;
}

.chat-footer :deep(.el-textarea__inner) {
  border: none;
  box-shadow: none;
  padding: 5px 0;
  font-size: 14px;
}

.action-bar {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  margin-top: 10px;
}

.tip {
  font-size: 12px;
  color: #999;
  margin-right: 15px;
}

/*群聊人数 */
.member-count { color: #909399; font-size: 12px; margin-left: 5px; font-weight: normal; }
.header-member-count { color: #909399; font-size: 15px; margin-left: 8px; font-weight: normal; }

/* 已读/未读状态样式 */
.read-status {
  font-size: 12px;
  color: #909399;
  margin-right: 8px;
  margin-bottom: 5px;
  white-space: nowrap;
}
.read-status.is-read { color: #409EFF; } /* 已读变成亮蓝色 */

/* 修复徽标和头像对齐 */
.badge-item { display: flex; }
</style>