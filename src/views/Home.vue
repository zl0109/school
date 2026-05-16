<template>
  <div class="home-wrapper">
    <div class="shortcut-container">
      <div class="nav-card" @click="router.push('/layout/notice')">
        <div class="nav-icon-box bg-blue"><el-icon><Bell /></el-icon></div>
        <span class="nav-label">通知与作业</span>
      </div>

      <div class="nav-card" @click="router.push('/layout/score')">
        <div class="nav-icon-box bg-green"><el-icon><DataLine /></el-icon></div>
        <span class="nav-label">成绩查看</span>
      </div>

      <div class="nav-card" @click="router.push('/layout/leave')">
        <div class="nav-icon-box bg-orange"><el-icon><Calendar /></el-icon></div>
        <span class="nav-label">请假审批</span>
      </div>

      <div class="nav-card" @click="router.push('/layout/message')">
        <el-badge :value="unreadMsgCount" :hidden="unreadMsgCount === 0" class="nav-badge">
          <div class="nav-icon-box bg-red"><el-icon><ChatDotRound /></el-icon></div>
        </el-badge>
        <span class="nav-label">消息互动</span>
      </div>

      <div v-if="currentUser.role !== 'student'" class="nav-card" @click="router.push('/layout/fee')">
        <el-badge :value="unpaidList.length" :hidden="unpaidList.length === 0" class="nav-badge">
          <div class="nav-icon-box bg-purple"><el-icon><Wallet /></el-icon></div>
        </el-badge>
        <span class="nav-label">缴费管理</span>
      </div>

    </div>

    <el-row :gutter="20" class="main-row">
      <el-col :span="15">
        <el-card class="news-card" shadow="never">
          <template #header>
            <div class="card-header">
              <span class="title-text">学校要闻</span>
              <el-button link type="primary" @click="router.push('/layout/notice')">更多公告</el-button>
            </div>
          </template>

          <div class="news-list">
            <div v-for="item in recentNotices" :key="item.noticeId" class="news-item" @click="router.push('/layout/notice')">
              <span class="news-title">
                <el-icon class="icon-margin"><Document /></el-icon>
                {{ item.title }}
              </span>
              <span class="news-time">{{ formatDate(item.publishTime) }}</span>
            </div>
            <el-empty v-if="recentNotices.length === 0" :image-size="100" description="暂无重要公告" style="padding: 40px 0;" />
          </div>
        </el-card>
      </el-col>

      <el-col :span="9">
        <div class="right-stack">
          <el-card class="info-panel" shadow="never">
            <template #header>
              <div class="card-header"><span class="title-text">账号详情</span></div>
            </template>
            <el-descriptions :column="1" size="large">
              <el-descriptions-item label="登录用户：">{{ currentUser.name || '系统用户' }}</el-descriptions-item>
              <el-descriptions-item label="权限角色：">
                <el-tag size="default" effect="light">{{ getRoleLabel(currentUser.role) }}</el-tag>
              </el-descriptions-item>
              <el-descriptions-item label="服务状态：">
                <span style="color: #67C23A; font-weight: bold;">正常运行</span>
              </el-descriptions-item>
            </el-descriptions>
          </el-card>

          <el-card v-if="currentUser.role === 'parent'" class="todo-panel" shadow="never">
            <template #header>
              <div class="card-header"><span class="title-text">待办事项</span></div>
            </template>

            <div class="todo-wrapper">
              <div v-for="fee in unpaidList" :key="fee.id" class="todo-item">
                <div class="todo-content">
                  <div class="todo-main-info">待缴纳：{{ fee.taskTitle }}</div>
                  <div class="todo-sub-info">金额：￥{{ fee.amount }}</div>
                </div>
                <el-button type="danger" plain @click="router.push('/layout/fee')">前往处理</el-button>
              </div>
              <el-empty v-if="unpaidList.length === 0" :image-size="80" description="暂无待办任务" style="padding: 20px 0;" />
            </div>
          </el-card>
        </div>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Document, Bell, DataLine, Calendar, ChatDotRound, Wallet } from '@element-plus/icons-vue'
import axios from 'axios'

const router = useRouter()
const currentUser = JSON.parse(localStorage.getItem('user') || '{}')
const recentNotices = ref([])
const unpaidList = ref([])
const unreadMsgCount = ref(0)

// 🌟 核心：引入与 Message.vue 完全一致的通信身份标识和群聊高水位线
const chatRole = currentUser.role === 'headmaster' ? 'teacher' : currentUser.role
const myUniqueId = `${chatRole}_${currentUser.userId}`
const groupReadRecordKey = `group_read_${myUniqueId}`

const formatDate = (val) => val ? val.split('T')[0] : '2026-04-23'

const getRoleLabel = (role) => {
  const map = { admin: '管理员', department: '教务处', headmaster: '班主任', parent: '家长', student: '学生' }
  return map[role] || '用户'
}

// 🌟 核心重构：完美复刻聊天室内部的红点计算逻辑，摒弃假接口
const fetchUnreadMessageCount = async () => {
  try {
    // 1. 先查出我加入了哪些群聊
    const contactRes = await axios.get(`http://localhost:8080/chat/contacts?role=${currentUser.role}&userId=${currentUser.userId}`)
    const groups = contactRes.data.groups || []
    const groupIds = groups.map(g => g.id).join(',')

    // 2. 拉取属于我的所有聊天记录
    const historyRes = await axios.get('http://localhost:8080/chat/history', {
      params: { myUniqueId: myUniqueId, classIds: groupIds }
    })
    const messages = historyRes.data || []

    let totalUnread = 0

    // 3. 统计私聊的未读数 (数据库里明确标记 isRead == 0 且发给我的)
    totalUnread += messages.filter(m =>
        m.chatType === 'PRIVATE' &&
        m.targetId === myUniqueId &&
        (m.isRead === 0 || m.isRead === '0')
    ).length

    // 4. 统计群聊的未读数 (利用保存在浏览器本地的高水位时间戳进行比对)
    const groupReadMap = JSON.parse(localStorage.getItem(groupReadRecordKey) || '{}')
    groups.forEach(group => {
      const lastReadTime = groupReadMap[group.id] || 0
      const unreadInThisGroup = messages.filter(m => {
        if (m.chatType !== 'GROUP' || m.targetId !== String(group.id)) return false
        if (m.senderId === myUniqueId) return false // 自己发的不算未读
        const msgTime = m.sendTime ? new Date(m.sendTime).getTime() : new Date().getTime()
        return msgTime > lastReadTime
      }).length
      totalUnread += unreadInThisGroup
    })

    // 5. 最终赋值，激活首页红色角标
    unreadMsgCount.value = totalUnread
  } catch (err) {
    console.error('智能未读消息计算失败', err)
  }
}

const fetchNotices = async () => {
  try {
    const res = await axios.get('http://localhost:8080/notice/list', {
      params: {
        role: currentUser.role,
        userId: currentUser.userId,
        classId: currentUser.classId
      }
    })
    const onlyNotices = res.data.filter(item => item.type === '通知' || item.type === '校园通知')
    recentNotices.value = onlyNotices.slice(0, 8)
  } catch (err) {
    console.error('获取公告失败', err)
  }
}

const fetchUnpaidFees = async () => {
  if (currentUser.role !== 'parent') return
  try {
    const recordRes = await axios.get(`http://localhost:8080/fee/myRecords/${currentUser.userId}`)
    const taskRes = await axios.get('http://localhost:8080/fee/tasks')

    unpaidList.value = recordRes.data
        .filter(r => r.payStatus === 0)
        .map(r => {
          const task = taskRes.data.find(t => t.id === r.taskId)
          return { ...r, taskTitle: task?.title || '未知费用', amount: task?.amount || 0 }
        })
  } catch (err) { console.error(err) }
}

onMounted(() => {
  fetchNotices()
  fetchUnpaidFees()
  fetchUnreadMessageCount()
})
</script>

<style scoped>
.home-wrapper {
  padding: 20px;
  background-color: #f5f7fa;
  min-height: calc(100vh - 100px);
  display: flex;
  flex-direction: column;
  gap: 25px;
}

/* 导航区样式*/
.shortcut-container {
  display: flex;
  gap: 20px;
}

.nav-card {
  flex: 1;
  height: 90px;
  background-color: #ffffff;
  border-radius: 10px;
  display: flex;
  align-items: center;
  padding: 0 20px;
  cursor: pointer;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.03); /* 极其轻柔的阴影 */
  border: 1px solid #ebeef5; /* 极细的边框勒出轮廓 */
  transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
}

.nav-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.08); /* 悬浮时阴影加深，产生浮起感 */
  border-color: #e4e7ed;
}

.nav-icon-box {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  margin-right: 15px;
}

.nav-label {
  font-size: 16px;
  font-weight: bold;
  color: #303133;
  letter-spacing: 1px;
}


.bg-blue { background-color: #ecf5ff; color: #409eff; }
.bg-green { background-color: #f0f9eb; color: #67c23a; }
.bg-orange { background-color: #fdf6ec; color: #e6a23c; }
.bg-red { background-color: #fef0f0; color: #f56c6c; }
.bg-purple { background-color: #f3f0ff; color: #722ed1; }

/* 核心布局优化：使用 align-items: stretch 让左右自动等高 */
.main-row {
  display: flex;
  align-items: stretch;
}

/* 标题统一风格 */
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.title-text {
  font-weight: bold;
  font-size: 16px;
  color: #303133;
  border-left: 4px solid #409eff;
  padding-left: 10px;
}

/* 左侧新闻卡片 */
.news-card {
  height: 100%; /* 充满整行高度 */
  border-radius: 6px;
}
.news-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 10px;
  border-bottom: 1px solid #ebeef5;
  cursor: pointer;
  transition: all 0.2s;
}
.news-item:hover {
  background-color: #f8f9fa;
  color: #409eff;
}
.news-title {
  font-size: 15px;
  color: #606266;
  display: flex;
  align-items: center;
}
.news-time { color: #909399; font-size: 13px; }
.icon-margin { margin-right: 8px; font-size: 16px;}

/* 右侧结构：取消定高，自适应内容 */
.right-stack {
  display: flex;
  flex-direction: column;
  gap: 20px;
  height: 100%;
}

.info-panel {
  border-radius: 6px;
  /* 移除死板的高度，让它自动适应内部内容 */
}

.todo-panel {
  flex: 1; /* 占据下方全部剩余空间 */
  display: flex;
  flex-direction: column;
  border-radius: 6px;
}

/* 待办事项精美排版 */
.todo-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: linear-gradient(135deg, #fffaf0 0%, #fff 100%);
  border: 1px solid #faecd8;
  padding: 15px 20px;
  margin-bottom: 12px;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(230, 162, 60, 0.05);
}
.todo-main-info { font-size: 15px; font-weight: bold; color: #E6A23C; }
.todo-sub-info { font-size: 13px; color: #F56C6C; margin-top: 5px; font-weight: bold;}
</style>