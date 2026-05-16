<template>
  <div class="fee-container">

    <el-card class="box-card flat-card" v-if="isManager" shadow="never">
      <template #header>
        <div class="card-header">
          <span class="header-title">
            <el-icon class="title-icon"><List /></el-icon>
            校园缴费台账控制台
          </span>
          <el-button type="primary" class="flat-btn" @click="fetchTasks">刷新数据</el-button>
        </div>
      </template>

      <el-table :data="taskList" style="width: 100%" border stripe>
        <el-table-column type="index" label="序号" width="60" align="center" />
        <el-table-column prop="title" label="收款名目" min-width="180" />

        <el-table-column prop="amount" label="单人金额 (元)" width="150" align="center">
          <template #default="scope">
            <span v-if="scope.row.amount > 0" class="money-text">￥{{ scope.row.amount }}</span>
            <span v-else class="status-tag independent">按人独立核算</span>
          </template>
        </el-table-column>

        <el-table-column prop="classId" label="收款班级ID" width="100" align="center" />
        <el-table-column label="发布时间" width="180">
          <template #default="scope">
            <span class="time-text">{{ scope.row.createTime ? new Date(scope.row.createTime).toLocaleString() : '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100" align="center">
          <template #default="scope">
            <el-tag :type="scope.row.status === 0 ? 'success' : 'info'" disable-transitions>
              {{ scope.row.status === 0 ? '收取中' : '已结束' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150" align="center" fixed="right">
          <template #default="scope">
            <el-button size="small" type="primary" plain class="flat-btn" @click="openDetail(scope.row)">查看明细</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-drawer v-model="detailVisible" title="缴费进度明细" size="55%" class="custom-drawer">
      <div v-if="currentTask" class="drawer-content">
        <div class="progress-panel">
          <h3 class="panel-title">{{ currentTask.title }}</h3>

          <div class="summary-area">
            <div class="summary-item">
              <span class="summary-label">预期总计：</span>
              <span class="summary-value">￥{{ totalExpectedAmount }}</span>
            </div>
            <el-divider direction="vertical" />
            <div class="summary-item">
              <span class="summary-label">已收总计：</span>
              <span class="summary-value success-color">￥{{ totalCollectedAmount }}</span>
            </div>
          </div>

          <el-progress
              :text-inside="true"
              :stroke-width="20"
              :percentage="payPercentage"
              :status="payPercentage === 100 ? 'success' : 'warning'"
              :format="() => `${paidCount} / ${recordList.length} 人`"
          />
        </div>

        <div class="action-row">
          <el-button type="warning" plain class="flat-btn" @click="remindUnpaid">
            <el-icon><Message /></el-icon> 一键提醒未交人员
          </el-button>
        </div>

        <el-table :data="recordList" style="width: 100%" height="calc(100vh - 280px)" border stripe>
          <el-table-column label="关联学生" min-width="100">
            <template #default="scope">
              {{ getStudentName(scope.row.studentId) }}
            </template>
          </el-table-column>
          <el-table-column label="缴费家长" min-width="100">
            <template #default="scope">
              {{ getParentName(scope.row.parentId) }}
            </template>
          </el-table-column>

          <el-table-column label="应缴金额" width="100" align="center">
            <template #default="scope">
              <span class="money-text">￥{{ scope.row.actualAmount != null ? scope.row.actualAmount : currentTask.amount }}</span>
            </template>
          </el-table-column>

          <el-table-column label="缴费状态" width="100" align="center">
            <template #default="scope">
              <span v-if="scope.row.payStatus === 1" class="status-tag success">已缴费</span>
              <span v-else class="status-tag danger">未缴费</span>
            </template>
          </el-table-column>
          <el-table-column label="支付时间" min-width="160">
            <template #default="scope">
              <span v-if="scope.row.payStatus === 1" class="time-text">
                {{ scope.row.payTime ? new Date(scope.row.payTime).toLocaleString() : '-' }}
              </span>
              <span v-else class="empty-text">-</span>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </el-drawer>

    <el-card class="box-card flat-card" v-if="isParent" shadow="never">
      <template #header>
        <div class="card-header">
          <span class="header-title">
            <el-icon class="title-icon"><Tickets /></el-icon>
            我的专属账单
          </span>
          <el-button type="primary" class="flat-btn" @click="fetchMyRecords">刷新账单</el-button>
        </div>
      </template>

      <el-table :data="myRecords" style="width: 100%" border stripe>
        <el-table-column label="缴费名目" min-width="180">
          <template #default="scope">
            <span class="task-title-text">{{ getTaskTitle(scope.row.taskId) }}</span>
          </template>
        </el-table-column>

        <el-table-column label="应付金额" width="120" align="center">
          <template #default="scope">
            <span class="money-text">￥{{ scope.row.actualAmount != null ? scope.row.actualAmount : getTaskAmount(scope.row.taskId) }}</span>
          </template>
        </el-table-column>

        <el-table-column label="关联学生" width="120" align="center">
          <template #default="scope">
            <el-tag type="info" disable-transitions>{{ getStudentName(scope.row.studentId) }}</el-tag>
          </template>
        </el-table-column>

        <el-table-column label="支付状态" width="120" align="center">
          <template #default="scope">
            <span v-if="scope.row.payStatus === 1" class="status-tag success">已完成</span>
            <span v-else class="status-tag danger">待支付</span>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="150" align="center">
          <template #default="scope">
            <el-button v-if="scope.row.payStatus === 0" size="small" type="warning" class="flat-btn" @click="handlePay(scope.row)">立即支付</el-button>
            <span v-else class="paid-success-text"><el-icon><Select /></el-icon> 支付成功</span>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import axios from 'axios'
import { ElMessage } from 'element-plus'
import { List, Tickets, Message, Select } from '@element-plus/icons-vue'

const currentUser = JSON.parse(localStorage.getItem('user') || '{}')
const isManager = computed(() => ['admin', 'department', 'leadership', 'headmaster', 'teacher'].includes(currentUser.role))
const isParent = computed(() => currentUser.role === 'parent')

// ================= 教职工状态与逻辑 =================
const taskList = ref([])
const recordList = ref([])
const detailVisible = ref(false)
const currentTask = ref(null)

const paidCount = computed(() => recordList.value.filter(r => r.payStatus === 1).length)
const payPercentage = computed(() => {
  if (recordList.value.length === 0) return 0
  return Math.round((paidCount.value / recordList.value.length) * 100)
})

const totalExpectedAmount = computed(() => {
  if (!currentTask.value) return 0
  return recordList.value.reduce((sum, r) => {
    const amt = r.actualAmount != null ? Number(r.actualAmount) : Number(currentTask.value.amount || 0)
    return sum + amt
  }, 0).toFixed(2)
})

const totalCollectedAmount = computed(() => {
  if (!currentTask.value) return 0
  return recordList.value.filter(r => r.payStatus === 1).reduce((sum, r) => {
    const amt = r.actualAmount != null ? Number(r.actualAmount) : Number(currentTask.value.amount || 0)
    return sum + amt
  }, 0).toFixed(2)
})

const fetchTasks = async () => {
  try {
    const res = await axios.get('http://localhost:8080/fee/tasks')
    taskList.value = res.data.sort((a, b) => new Date(b.createTime) - new Date(a.createTime))
  } catch (e) {
    console.error('获取台账失败', e)
  }
}

const openDetail = async (task) => {
  currentTask.value = task
  try {
    const res = await axios.get(`http://localhost:8080/fee/records/${task.id}`)
    recordList.value = res.data
    detailVisible.value = true
  } catch (e) {
    ElMessage.error('获取明细失败')
  }
}

const remindUnpaid = async () => {
  const unpaidRecords = recordList.value.filter(r => r.payStatus === 0)

  if (unpaidRecords.length === 0) {
    ElMessage.success('全班都已缴费，无需提醒！')
    return
  }

  const parentIds = unpaidRecords.map(r => r.parentId)

  try {
    await axios.post('http://localhost:8080/fee/remind', {
      taskId: currentTask.value.id,
      taskTitle: currentTask.value.title,
      parentIds: parentIds,
      teacherId: currentUser.userId
    })

    ElMessage.success(`系统已成功向 ${unpaidRecords.length} 名未交费家长发送了催缴提醒消息！`)
  } catch (error) {
    console.error(error)
    ElMessage.error('发送提醒失败，请检查网络或后端服务')
  }
}

// ================= 全局字典翻译逻辑 =================
const allTasksDict = ref([])
const allStudentsDict = ref([])
const allParentsDict = ref([])

const getTaskTitle = (id) => allTasksDict.value.find(t => t.id === id)?.title || '加载中...'
const getTaskAmount = (id) => allTasksDict.value.find(t => t.id === id)?.amount || 0

const getStudentName = (id) => {
  if (!allStudentsDict.value || !allStudentsDict.value.length) return `学生(${id})`
  const stu = allStudentsDict.value.find(s => s.studentId == id || s.id == id)
  return stu ? stu.name : `学生(${id})`
}

const getParentName = (id) => {
  if (!allParentsDict.value || !allParentsDict.value.length) return `家长(${id})`
  const p = allParentsDict.value.find(p => p.id == id || p.parentId == id)
  return p ? p.name : `家长(${id})`
}

const loadGlobalDicts = async () => {
  try {
    const stuRes = await axios.get('http://localhost:8080/fee/students')
    allStudentsDict.value = stuRes.data.data || stuRes.data
  } catch(e) {
    console.error('获取学生名单失败', e)
  }

  try {
    const parRes = await axios.get('http://localhost:8080/fee/parents')
    allParentsDict.value = parRes.data.data || parRes.data
  } catch(e) {
    console.error('获取家长名单失败', e)
  }
}

// ================= 家长状态与逻辑 =================
const myRecords = ref([])

const fetchMyRecords = async () => {
  try {
    const res = await axios.get(`http://localhost:8080/fee/myRecords/${currentUser.userId}`)
    myRecords.value = res.data

    const taskRes = await axios.get('http://localhost:8080/fee/tasks')
    allTasksDict.value = taskRes.data
  } catch (e) {
    console.error('获取个人账单失败', e)
  }
}

// ================= 🌟 真实支付宝拉起逻辑 =================
const handlePay = (row) => {
  // 1. 获取账单数据库的底层流水主键
  const recordId = row.id || row.recordId

  if (!recordId) {
    ElMessage.error('缺失底层流水账单主键，无法拉起收银台')
    return
  }

  // 2. 借助我们已有的字典方法，获取准确的账单标题和金额
  const title = getTaskTitle(row.taskId)
  const amount = row.actualAmount != null ? row.actualAmount : getTaskAmount(row.taskId)

  // 3. 拼接支付宝沙箱网关请求地址
  const payUrl = `http://localhost:8080/alipay/pay?recordId=${recordId}&amount=${amount}&title=${encodeURIComponent(title)}`

  // 4. 彻底抛弃虚假的弹窗与 Axios 请求，直接让浏览器跳转！
  window.location.href = payUrl
}

// ================= 初始化 =================
onMounted(() => {
  loadGlobalDicts()
  if (isManager.value) fetchTasks()
  if (isParent.value) fetchMyRecords()
})
</script>

<style scoped>
/* ================= 极简扁平化企业级 UI ================= */
.fee-container { padding: 15px; background-color: #f5f7fa; min-height: calc(100vh - 60px); }

.flat-card { border: 1px solid #ebeef5; border-radius: 4px; background-color: #ffffff; }
.card-header { display: flex; justify-content: space-between; align-items: center; }
.header-title { display: flex; align-items: center; font-weight: bold; font-size: 16px; color: #262626; }
.title-icon { margin-right: 8px; font-size: 18px; color: #1890ff; }

.flat-btn { border-radius: 2px; padding: 8px 15px; font-weight: 400; }

.task-title-text { font-weight: 500; color: #262626; }
.money-text { color: #f5222d; font-weight: bold; font-family: "Helvetica Neue", Helvetica, Arial, sans-serif; }
.time-text { color: #8c8c8c; font-size: 13px; }
.empty-text { color: #d9d9d9; }

/* 纯CSS写的文字状态标签，拒绝花哨 */
.status-tag { display: inline-block; padding: 2px 8px; font-size: 12px; border-radius: 2px; font-weight: 500; }
.status-tag.success { background-color: #f6ffed; border: 1px solid #b7eb8f; color: #52c41a; }
.status-tag.danger { background-color: #fff1f0; border: 1px solid #ffa39e; color: #f5222d; }
.status-tag.independent { background-color: #fffbe6; border: 1px solid #ffe58f; color: #fa8c16; }

.paid-success-text { color: #52c41a; font-weight: 500; font-size: 13px; display: inline-flex; align-items: center; gap: 4px; }

/* 抽屉样式优化 */
.drawer-content { padding: 0 20px; }
.progress-panel { background: #fafafa; padding: 20px; border-radius: 4px; margin-bottom: 20px; border: 1px solid #ebeef5; }
.panel-title { margin-top: 0; margin-bottom: 15px; color: #262626; font-size: 16px; }

.summary-area { display: flex; align-items: center; margin-bottom: 20px; background-color: #ffffff; padding: 10px 15px; border-radius: 2px; border: 1px solid #f0f0f0; }
.summary-item { display: flex; align-items: center; }
.summary-label { color: #8c8c8c; font-size: 14px; }
.summary-value { font-size: 18px; font-weight: bold; color: #262626; }
.success-color { color: #52c41a; }

.action-row { margin-bottom: 15px; display: flex; justify-content: flex-end; }
</style>