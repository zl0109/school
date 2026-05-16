<template>
  <div class="chat-container">
    <div class="chat-sidebar">
      <div class="sidebar-header">
        <el-input v-model="searchKey" placeholder="搜索联系人..." prefix-icon="Search" clearable class="flat-input" />
      </div>

      <el-scrollbar class="contact-list">
        <div class="group-title" v-if="sortedGroups.length > 0">班级交流群</div>
        <div
            v-for="group in sortedGroups"
            :key="group.id"
            :class="['contact-item', activeChat?.id === group.id ? 'active' : '']"
            @click="selectChat(group)"
        >
          <el-badge :value="getGroupUnreadCount(group)" :hidden="getGroupUnreadCount(group) === 0" class="badge-item">
            <div class="avatar group-avatar"><el-icon><ChatLineSquare /></el-icon></div>
          </el-badge>
          <div class="contact-info">
            <div class="contact-name">
              {{ group.name }}
              <span class="member-count" v-if="group.memberCount">({{ group.memberCount }})</span>
            </div>
          </div>
        </div>

        <div class="group-title" style="margin-top: 15px;" v-if="filteredUsers.length > 0">私聊联系人</div>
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
      <div class="chat-header">
        <span class="chat-title">{{ activeChat.name }}</span>
      </div>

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

            <div class="message-content">
              <div class="message-header" :class="{'me-header': msg.senderId === myUniqueId}">
                <span class="sender-name" v-if="msg.senderId !== myUniqueId">{{ msg.senderName || msg.sender }}</span>
                <span class="chat-time">{{ formatChatTime(msg.sendTime) }}</span>
                <span v-if="msg.senderId === myUniqueId && msg.chatType === 'PRIVATE'" class="read-status" :class="{'is-read': msg.isRead === 1 || msg.isRead === '1'}">
                  {{ (msg.isRead === 1 || msg.isRead === '1') ? '已读' : '未读' }}
                </span>
              </div>

              <div class="bubble" v-if="!msg.msgType || msg.msgType === 'TEXT'">{{ msg.content }}</div>

              <div v-else-if="msg.msgType === 'FEE'" class="fee-card" :class="{'is-paid': checkIsPaid(msg)}">
                <div class="fee-card-top">
                  <div class="fee-icon">¥</div>
                  <div class="fee-info">
                    <div class="fee-title">{{ JSON.parse(msg.content).title }}</div>
                    <div class="fee-amount">￥{{ JSON.parse(msg.content).amount }}</div>
                  </div>
                </div>
                <div class="fee-card-bottom">
                  <template v-if="currentUser.role === 'parent'">
                    <el-button v-if="!checkIsPaid(msg)" type="primary" size="small" class="flat-btn w-full" @click="handleRealPay(msg)">立即支付</el-button>
                    <span v-else class="paid-text"><el-icon><Select /></el-icon> 支付完成</span>
                  </template>

                  <template v-else-if="currentUser.role === 'student'">
                    <span style="font-size: 13px; color: #fa8c16; font-weight: bold; display: flex; align-items: center; gap: 5px;">
                      <el-icon><Bell /></el-icon> 请提醒家长完成缴费
                    </span>
                  </template>

                  <template v-else>
                    <span class="view-detail" @click="router.push('/layout/fee')">查看缴费进度 <el-icon><ArrowRight /></el-icon></span>
                  </template>
                </div>
              </div>

              <div v-else class="image-bubble">
                <el-image :src="msg.content" :preview-src-list="[msg.content]" class="chat-image" />
              </div>
            </div>

            <div class="avatar msg-avatar me" v-if="msg.senderId === myUniqueId">
              {{ (currentUser.userName || '我').charAt(0) }}
            </div>
          </div>
        </div>
      </el-scrollbar>

      <div class="chat-footer">
        <div class="action-bar">
          <el-upload action="http://localhost:8080/file/upload" :show-file-list="false" :on-success="handleImageSuccess" accept="image/*">
            <el-button class="tool-btn"><el-icon><Picture /></el-icon> 图片</el-button>
          </el-upload>

          <el-button v-if="activeChat?.type === 'GROUP' && currentUser.role === 'headmaster'" class="tool-btn text-warning" @click="openFeeDialog">
            <el-icon><Money /></el-icon> 发起收款
          </el-button>
        </div>

        <el-input v-model="inputText" type="textarea" :rows="3" placeholder="输入内容..." resize="none" class="flat-textarea" @keydown.enter.prevent="sendMessage" />

        <div class="send-action">
          <span class="tip">Enter 发送</span>
          <el-button type="primary" class="flat-btn" @click="sendMessage">发送</el-button>
        </div>
      </div>
    </div>

    <div class="chat-main empty-state" v-else>
      <el-icon class="empty-icon"><ChatDotRound /></el-icon>
      <p>选择联系人开始沟通</p>
    </div>
  </div>

  <el-dialog v-model="feeDialogVisible" title="发起班级群收款" width="580px" class="modern-dialog" destroy-on-close>
    <div class="fee-form-container">
      <div class="fee-row">
        <span class="fee-label">收款名目</span>
        <el-input v-model="feeForm.title" placeholder="如：班级活动经费" class="flat-input" />
      </div>

      <div class="fee-row">
        <span class="fee-label">收款模式</span>
        <el-radio-group v-model="feeForm.feeType" class="flat-radio">
          <el-radio-button label="UNIFORM">统一金额</el-radio-button>
          <el-radio-button label="INDIVIDUAL">按人填金额</el-radio-button>
        </el-radio-group>
      </div>

      <div class="fee-row">
        <span class="fee-label">参与人员</span>
        <el-radio-group v-model="feeForm.targetType" class="flat-radio">
          <el-radio-button label="ALL">全体学生</el-radio-button>
          <el-radio-button label="PARTIAL">部分学生</el-radio-button>
        </el-radio-group>
      </div>

      <div v-if="feeForm.targetType === 'PARTIAL'" class="target-selection">
        <div class="selection-title">请选择需要缴费的学生：</div>
        <el-checkbox-group v-model="feeForm.selectedStudents" class="flat-checkbox-group">
          <el-checkbox v-for="stu in currentClassStudents" :key="stu.studentId" :label="stu.studentId" border>
            {{ stu.name }}
          </el-checkbox>
        </el-checkbox-group>
      </div>

      <div class="amount-setting-area">
        <div v-if="feeForm.feeType === 'UNIFORM'" class="fee-row align-center">
          <span class="fee-label">单人金额(元)</span>
          <el-input-number v-model="feeForm.uniformAmount" :min="0.01" :precision="2" :step="10" class="flat-input-number" />
        </div>

        <div v-else class="individual-amount-list">
          <div class="selection-title">请为下列学生设置独立金额：</div>
          <div class="individual-row" v-for="stu in activeStudentsForFee" :key="stu.studentId">
            <span class="stu-name">{{ stu.name }}</span>
            <el-input-number v-model="feeForm.individualAmounts[stu.studentId]" :min="0" :precision="2" :controls="false" placeholder="输入金额" class="flat-input-number w-120" />
          </div>
          <div v-if="activeStudentsForFee.length === 0" class="text-hint">请先在上方选择参与人员</div>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer-layout">
        <div class="total-display">总计：<span class="total-number">￥{{ calculatedTotalFee }}</span></div>
        <div>
          <el-button class="flat-btn" @click="feeDialogVisible = false">取消</el-button>
          <el-button type="primary" class="flat-btn" @click="submitFeeTask" :loading="isSubmitting" :disabled="calculatedTotalFee <= 0">确认发起</el-button>
        </div>
      </div>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, reactive, onMounted, onUnmounted, computed, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'
import { ElMessage } from 'element-plus'
import { Search, ChatLineSquare, Picture, Money, Select, ArrowRight, ChatDotRound, Bell } from '@element-plus/icons-vue'

const router = useRouter()
const currentUser = JSON.parse(localStorage.getItem('user') || '{}')
const chatRole = currentUser.role === 'headmaster' ? 'teacher' : currentUser.role
const myUniqueId = `${chatRole}_${currentUser.userId}`

const searchKey = ref('')
const groups = ref([])
const users = ref([])
const activeChat = ref(null)
const messages = ref([])
const inputText = ref('')
let ws = null
const scrollbarRef = ref(null)

const feeDialogVisible = ref(false)
const isSubmitting = ref(false)
const allStudentsDict = ref([])

// ================= 群聊未读(高水位线)机制 =================
const groupReadRecordKey = `group_read_${myUniqueId}`
const groupReadMap = reactive(JSON.parse(localStorage.getItem(groupReadRecordKey) || '{}'))

const saveGroupReadRecord = (groupId) => {
  const groupMsgs = messages.value.filter(m => m.chatType === 'GROUP' && m.targetId === String(groupId))
  if (groupMsgs.length > 0) {
    const latestMsg = groupMsgs[groupMsgs.length - 1]
    const time = latestMsg.sendTime ? new Date(latestMsg.sendTime).getTime() : new Date().getTime()
    groupReadMap[groupId] = time
    localStorage.setItem(groupReadRecordKey, JSON.stringify(groupReadMap))
  }
}

const getGroupUnreadCount = (group) => {
  const lastReadTime = groupReadMap[group.id] || 0
  return messages.value.filter(m => {
    if (m.chatType !== 'GROUP' || m.targetId !== String(group.id)) return false
    if (m.senderId === myUniqueId) return false
    const msgTime = m.sendTime ? new Date(m.sendTime).getTime() : new Date().getTime()
    return msgTime > lastReadTime
  }).length
}

// ================= 🌟 真实支付宝支付与状态回显逻辑 =================
const myPaidTaskIds = ref(new Set())
const myFeeRecordsMap = ref(new Map()) // 核心新增：专门用来缓存自己的流水记录

const loadMyFeeStatus = async () => {
  if (currentUser.role === 'parent') {
    try {
      const res = await axios.get(`http://localhost:8080/fee/myRecords/${currentUser.userId}`)
      res.data.forEach(r => {
        // 将 taskId 作为键，完整的记录实体存起来
        myFeeRecordsMap.value.set(r.taskId, r)
        // 渲染绿色“支付完成”角标
        if (r.payStatus === 1 || r.payStatus === '1') {
          myPaidTaskIds.value.add(r.taskId)
        }
      })
    } catch (error) {
      console.error('同步缴费状态失败', error)
    }
  }
}

const checkIsPaid = (msg) => {
  if (msg.msgType !== 'FEE') return false
  try {
    const content = JSON.parse(msg.content)
    return myPaidTaskIds.value.has(content.taskId)
  } catch (e) {
    return false
  }
}

const handleRealPay = (msg) => {
  try {
    const content = JSON.parse(msg.content)
    // 🌟 核心匹配：从刚才拉取的缓存库中，精准找到专属于这个家长的真实数据库流水记录
    const record = myFeeRecordsMap.value.get(content.taskId)

    if (!record) {
      ElMessage.warning('系统暂未生成您的专属账单流水，或您无需参与此缴费')
      return
    }

    // 提取真正的数据库主键 (适配你的 FeeRecord 实体类字段，如 recordId 或 id)
    const recordId = record.recordId || record.id
    const amount = record.actualAmount || content.amount // 优先取数据库里针对此人动态计算的真实应付金额
    const title = content.title || '班级系统缴费'

    if (!recordId) {
      ElMessage.error('缺失底层流水账单主键，无法拉起收银台')
      return
    }

    // 拼接后端支付宝沙箱接口，并进行安全的 URL 编码
    const payUrl = `http://localhost:8080/alipay/pay?recordId=${recordId}&amount=${amount}&title=${encodeURIComponent(title)}`

    // 抛弃所有的 Axios，将控制权交给支付宝页面！
    window.location.href = payUrl

  } catch (e) {
    ElMessage.error('账单数据解析异常')
  }
}

// ================= 发起收款与表单逻辑 =================
const feeForm = reactive({
  title: '',
  feeType: 'UNIFORM',
  targetType: 'ALL',
  uniformAmount: 100,
  selectedStudents: [],
  individualAmounts: {}
})

const currentClassStudents = computed(() => {
  if (!activeChat.value || activeChat.value.type !== 'GROUP') return []
  return allStudentsDict.value.filter(s => s.classId === parseInt(activeChat.value.id))
})

const activeStudentsForFee = computed(() => {
  if (feeForm.targetType === 'ALL') return currentClassStudents.value
  return currentClassStudents.value.filter(s => feeForm.selectedStudents.includes(s.studentId))
})

const calculatedTotalFee = computed(() => {
  let total = 0
  if (feeForm.feeType === 'UNIFORM') {
    total = activeStudentsForFee.value.length * feeForm.uniformAmount
  } else {
    activeStudentsForFee.value.forEach(stu => {
      total += (feeForm.individualAmounts[stu.studentId] || 0)
    })
  }
  return total.toFixed(2)
})

const openFeeDialog = () => {
  feeForm.title = ''
  feeForm.feeType = 'UNIFORM'
  feeForm.targetType = 'ALL'
  feeForm.uniformAmount = 100
  feeForm.selectedStudents = []
  feeForm.individualAmounts = {}
  feeDialogVisible.value = true
}

const submitFeeTask = async () => {
  if (!feeForm.title.trim()) return ElMessage.warning('请输入收款名目')
  if (activeStudentsForFee.value.length === 0) return ElMessage.warning('至少需要选择一名参与人员')

  const payloadDetails = activeStudentsForFee.value.map(stu => ({
    studentId: stu.studentId,
    amount: feeForm.feeType === 'UNIFORM' ? feeForm.uniformAmount : (feeForm.individualAmounts[stu.studentId] || 0)
  })).filter(item => item.amount > 0)

  if (payloadDetails.length === 0) return ElMessage.warning('收款总额不能为0')

  isSubmitting.value = true
  try {
    const res = await axios.post('http://localhost:8080/fee/createAdvanced', {
      title: feeForm.title,
      classId: activeChat.value.id,
      initiatorId: currentUser.userId,
      feeType: feeForm.feeType,
      targetType: feeForm.targetType,
      details: payloadDetails
    })

    if (res.data.code === 200) {
      const feeContent = JSON.stringify({
        title: feeForm.title,
        amount: feeForm.feeType === 'UNIFORM' ? feeForm.uniformAmount : '按人独立核算',
        taskId: res.data.taskId
      })

      ws.send(JSON.stringify({
        chatType: 'GROUP',
        targetId: activeChat.value.id,
        senderId: myUniqueId,
        senderName: currentUser.userName || currentUser.name || '班主任',
        msgType: 'FEE',
        content: feeContent
      }))

      ElMessage.success('收款发布成功')
      feeDialogVisible.value = false
    } else {
      ElMessage.error(res.data.msg || '发布失败')
    }
  } catch (error) {
    ElMessage.error('发布失败，请检查网络服务')
  } finally {
    isSubmitting.value = false
  }
}

// ================= 聊天与基础通讯逻辑 =================
const getUnreadCount = (user) => {
  return messages.value.filter(m => m.chatType === 'PRIVATE' && m.senderId === user.id && m.targetId === myUniqueId && (m.isRead === 0 || m.isRead === '0')).length
}

const loadContactsAndGlobal = async () => {
  try {
    const res = await axios.get(`http://localhost:8080/chat/contacts?role=${currentUser.role}&userId=${currentUser.userId}`)
    groups.value = res.data.groups || []
    users.value = (res.data.users || []).filter(u => u.id !== myUniqueId)

    const stuRes = await axios.get('http://localhost:8080/score/students')
    allStudentsDict.value = stuRes.data.data || stuRes.data || []
  } catch (error) {
    console.error('基础数据加载失败')
  }
}

const loadHistory = async () => {
  try {
    const groupIds = groups.value.map(g => g.id).join(',')
    const res = await axios.get('http://localhost:8080/chat/history', { params: { myUniqueId, classIds: groupIds } })
    messages.value = res.data.map(m => ({ ...m, senderName: m.sender || '未知' }))
    scrollToBottom()

    if (!activeChat.value && groups.value.length > 0) {
      activeChat.value = groups.value[0]
      saveGroupReadRecord(activeChat.value.id)
    }
  } catch (error) {}
}

const formatChatTime = (timeStr) => {
  if (!timeStr) return '';
  const date = new Date(timeStr);
  const isToday = date.toDateString() === new Date().toDateString();
  const time = date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
  return isToday ? time : `${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')} ${time}`;
}

const currentChatMessages = computed(() => {
  if (!activeChat.value) return []
  return messages.value.filter(msg => {
    if (activeChat.value.type === 'GROUP') {
      return msg.chatType === 'GROUP' && msg.targetId === String(activeChat.value.id)
    } else {
      const isMeToTarget = msg.senderId === myUniqueId && msg.targetId === String(activeChat.value.id)
      const isTargetToMe = msg.senderId === String(activeChat.value.id) && msg.targetId === myUniqueId
      return msg.chatType === 'PRIVATE' && (isMeToTarget || isTargetToMe)
    }
  })
})

const sortedGroups = computed(() => {
  const list = [...groups.value]
  list.forEach(g => {
    let lastIndex = -1
    for (let i = messages.value.length - 1; i >= 0; i--) {
      if (messages.value[i].chatType === 'GROUP' && messages.value[i].targetId === String(g.id)) { lastIndex = i; break; }
    }
    g.lastMsgIndex = lastIndex
  })
  return list.sort((a, b) => b.lastMsgIndex - a.lastMsgIndex)
})

const filteredUsers = computed(() => {
  const list = [...users.value]
  list.forEach(u => {
    let lastIndex = -1
    for (let i = messages.value.length - 1; i >= 0; i--) {
      const m = messages.value[i]
      if (m.chatType === 'PRIVATE' && ((m.senderId === myUniqueId && m.targetId === u.id) || (m.senderId === u.id && m.targetId === myUniqueId))) { lastIndex = i; break; }
    }
    u.lastMsgIndex = lastIndex
  })
  list.sort((a, b) => b.lastMsgIndex - a.lastMsgIndex)
  if (searchKey.value) return list.filter(u => u.name.includes(searchKey.value))
  return list
})

const selectChat = (chat) => {
  activeChat.value = chat
  scrollToBottom()

  if (chat.type === 'PRIVATE' && getUnreadCount(chat) > 0) {
    messages.value.forEach(m => { if (m.senderId === chat.id && m.targetId === myUniqueId) m.isRead = 1 })
    if (ws) ws.send(JSON.stringify({ type: 'READ_ACK', targetId: chat.id, senderId: myUniqueId }))
  } else if (chat.type === 'GROUP') {
    saveGroupReadRecord(chat.id)
  }
}

const initWebSocket = () => {
  if (!myUniqueId) return
  ws = new WebSocket(`ws://localhost:8080/chat/${myUniqueId}`)
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data)
    if (msg.type === 'READ_ACK') {
      messages.value.forEach(m => { if (m.senderId === myUniqueId && m.targetId === msg.senderId) m.isRead = 1 })
      return
    }
    if (msg.chatType === 'PRIVATE' && activeChat.value && activeChat.value.id === msg.senderId) {
      msg.isRead = 1
      ws.send(JSON.stringify({ type: 'READ_ACK', targetId: msg.senderId, senderId: myUniqueId }))
    } else {
      msg.isRead = parseInt(msg.isRead || 0)
    }
    messages.value.push(msg)
    scrollToBottom()

    if (msg.chatType === 'GROUP' && activeChat.value && activeChat.value.id == msg.targetId) {
      saveGroupReadRecord(msg.targetId)
    }
  }
}

const sendMessage = () => {
  if (!inputText.value.trim() || !activeChat.value) return
  ws.send(JSON.stringify({
    type: 'CHAT',
    chatType: activeChat.value.type,
    targetId: String(activeChat.value.id),
    senderId: myUniqueId,
    senderName: currentUser.userName || currentUser.name || '未知发送人',
    content: inputText.value,
    msgType: 'TEXT',
    isRead: 0
  }))
  inputText.value = ''
}

const handleImageSuccess = (res) => {
  if (res.code === 200 && activeChat.value) {
    ws.send(JSON.stringify({
      type: 'CHAT',
      chatType: activeChat.value.type,
      targetId: String(activeChat.value.id),
      senderId: myUniqueId,
      senderName: currentUser.userName || currentUser.name || '未知发送人',
      content: res.url,
      msgType: 'IMAGE',
      isRead: 0
    }))
  }
}

const scrollToBottom = () => {
  nextTick(() => {
    const scrollWrap = scrollbarRef.value?.wrapRef
    if (scrollWrap) scrollWrap.scrollTop = scrollWrap.scrollHeight
  })
}

onMounted(async () => {
  await loadContactsAndGlobal()
  await loadHistory()
  await loadMyFeeStatus()
  initWebSocket()
})

onUnmounted(() => { if (ws) ws.close() })
</script>

<style scoped>
/*基础框架*/
.chat-container {
  display: flex;
  height: calc(100vh - 100px);
  background-color: #ffffff;
  border: 1px solid #ebeef5;
  border-radius: 4px;
  box-shadow: none;
  overflow: hidden;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
}

.chat-sidebar {
  width: 280px;
  background-color: #fafafa;
  border-right: 1px solid #ebeef5;
  display: flex;
  flex-direction: column;
}

.sidebar-header { padding: 15px; }
.flat-input :deep(.el-input__wrapper) { border-radius: 2px; box-shadow: 0 0 0 1px #dcdfe6 inset; }
.flat-input :deep(.el-input__wrapper:hover), .flat-input :deep(.el-input__wrapper.is-focus) { box-shadow: 0 0 0 1px #1890ff inset; }

.group-title { font-size: 12px; color: #8c8c8c; padding: 10px 15px 5px; font-weight: 500; }
.contact-item { display: flex; align-items: center; padding: 12px 15px; cursor: pointer; transition: background 0.2s; }
.contact-item:hover { background-color: #f0f2f5; }
.contact-item.active { background-color: #e6f7ff; border-right: 3px solid #1890ff; }

.badge-item { display: flex; }

/* 微信风格微圆角头像 */
.avatar { width: 40px; height: 40px; border-radius: 4px; display: flex; align-items: center; justify-content: center; color: #fff; font-size: 14px; flex-shrink: 0; }
.group-avatar { background-color: #1890ff; }
.user-avatar { background-color: #52c41a; }
.msg-avatar { background-color: #bfbfbf; width: 38px; height: 38px; border-radius: 4px; }
.msg-avatar.me { background-color: #409EFF; }

.contact-info { margin-left: 12px; flex: 1; overflow: hidden; }
.contact-name { font-size: 14px; color: #262626; white-space: nowrap; text-overflow: ellipsis; overflow: hidden; }
.member-count { color: #8c8c8c; font-size: 12px; margin-left: 4px; }

/* 聊天主区 */
.chat-main { flex: 1; display: flex; flex-direction: column; background-color: #ffffff; }
.empty-state { align-items: center; justify-content: center; color: #bfbfbf; }
.empty-icon { font-size: 40px; margin-bottom: 15px; color: #d9d9d9; }
.chat-header { height: 50px; padding: 0 20px; display: flex; align-items: center; border-bottom: 1px solid #ebeef5; }
.chat-title { font-size: 15px; font-weight: 500; color: #262626; }

/*微信气泡*/
.message-area { flex: 1; padding: 20px; background-color: #f5f5f5; } /* 微信经典的浅灰背景 */
.message-wrapper { display: flex; margin-bottom: 24px; align-items: flex-start; }
.message-wrapper.is-me { justify-content: flex-end; }
.message-content { max-width: 60%; margin: 0 12px; display: flex; flex-direction: column; }

.message-header { display: flex; align-items: baseline; margin-bottom: 6px; }
.me-header { justify-content: flex-end; }
.sender-name { font-size: 12px; color: #8c8c8c; }
.chat-time { font-size: 11px; color: #bfbfbf; margin: 0 8px; }
.read-status { font-size: 11px; color: #bfbfbf; }
.read-status.is-read { color: #1890ff; }

/*微信绿与白色气泡设计 */
.bubble {
  padding: 10px 14px;
  border-radius: 8px;
  font-size: 14px;
  line-height: 1.5;
  color: #333;
  box-shadow: 0 1px 3px rgba(0,0,0,0.05); /* 极轻微的阴影替代硬边框 */
  border: none;
  word-break: break-all;
}
.is-other .bubble {
  background-color: #ffffff;
  border-top-left-radius: 2px; /* 模拟微信尖角 */
}
.is-me .bubble {
  background-color: #95ec69; /* 经典微信绿 */
  border-top-right-radius: 2px;
}

.chat-image { max-width: 240px; border-radius: 4px; display: block; box-shadow: 0 1px 3px rgba(0,0,0,0.05); }

/* 底部操作区 */
.chat-footer {
  height: auto;
  min-height: 150px;
  flex-shrink: 0;
  background-color: #ffffff;
  border-top: 1px solid #ebeef5;
  display: flex;
  flex-direction: column;
}
.action-bar { padding: 8px 15px; display: flex; align-items: center; border-bottom: 1px solid #fafafa; }
.tool-btn { border: none; padding: 4px 8px; height: auto; color: #595959; font-size: 13px; background: transparent; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; }
.tool-btn:hover { color: #1890ff; background-color: #f5f5f5; border-radius: 2px; }
.text-warning { color: #faad14; }

.flat-textarea { flex: 1; }
.flat-textarea :deep(.el-textarea__inner) { border: none; box-shadow: none; border-radius: 0; padding: 10px 15px 5px; font-size: 14px; height: 100%; }
.flat-textarea :deep(.el-textarea__inner:focus) { box-shadow: none; }

.send-action { padding: 5px 15px 15px; display: flex; justify-content: flex-end; align-items: center; }
.tip { font-size: 12px; color: #bfbfbf; margin-right: 15px; }
.flat-btn { border-radius: 2px; padding: 0 20px; font-weight: 400; }

/* 收款卡片融入气泡流 */
.fee-card { width: 240px; background-color: #ffffff; border-radius: 6px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.05); }
.is-me .fee-card { border-top-right-radius: 2px; }
.is-other .fee-card { border-top-left-radius: 2px; }
.fee-card-top { background-color: #fa9d3b; padding: 15px; display: flex; align-items: center; color: white; }
.fee-icon { width: 32px; height: 32px; background-color: rgba(255,255,255,0.2); border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 18px; font-weight: bold; margin-right: 12px; }
.fee-title { font-size: 13px; margin-bottom: 4px; opacity: 0.9; }
.fee-amount { font-size: 18px; font-weight: bold; }
.fee-card-bottom { padding: 10px 15px; display: flex; justify-content: center; background-color: #ffffff; }
.view-detail { font-size: 12px; color: #8c8c8c; cursor: pointer; display: flex; align-items: center; }
.view-detail:hover { color: #1890ff; }
.paid-text { color: #52c41a; font-size: 13px; }
.w-full { width: 100%; }

/* 收款表单 UI */
.fee-form-container { padding: 0 10px; }
.fee-row { display: flex; margin-bottom: 20px; }
.align-center { align-items: center; }
.fee-label { width: 80px; font-size: 14px; color: #595959; flex-shrink: 0; line-height: 32px; }
.flat-radio :deep(.el-radio-button__inner) { border-radius: 2px; box-shadow: none !important; border: 1px solid #dcdfe6; }
.flat-radio :deep(.el-radio-button:first-child .el-radio-button__inner) { border-left: 1px solid #dcdfe6; }

.target-selection { margin-bottom: 20px; padding: 15px; background-color: #fafafa; border: 1px solid #ebeef5; border-radius: 2px; }
.selection-title { font-size: 13px; color: #8c8c8c; margin-bottom: 12px; }
.flat-checkbox-group .el-checkbox { margin-right: 10px; margin-bottom: 10px; border-radius: 2px; }

.amount-setting-area { border-top: 1px dashed #ebeef5; padding-top: 20px; }
.individual-amount-list { max-height: 200px; overflow-y: auto; padding-right: 10px; }
.individual-row { display: flex; justify-content: space-between; align-items: center; padding: 8px 0; border-bottom: 1px solid #fafafa; }
.stu-name { font-size: 14px; color: #262626; }
.flat-input-number :deep(.el-input__wrapper) { border-radius: 2px; }
.w-120 { width: 130px; }
.text-hint { font-size: 13px; color: #bfbfbf; text-align: center; padding: 20px 0; }

.dialog-footer-layout { display: flex; justify-content: space-between; align-items: center; width: 100%; }
.total-display { font-size: 14px; color: #595959; }
.total-number { font-size: 20px; font-weight: bold; color: #f5222d; }
</style>