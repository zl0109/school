<template>
  <div>
    <el-card>
      <template #header>
        <div class="card-header">
          <span>📅 请假审批</span>
          <el-button v-if="currentUser.role === 'parent'" type="primary" size="small" @click="handleAdd">发起请假</el-button>
        </div>
      </template>

      <el-table :data="tableData" style="width: 100%" border stripe>
        <el-table-column prop="studentName" label="请假学生" width="120">
          <template #default="scope">
            <strong>{{ scope.row.studentName || '未知学生' }}</strong>
          </template>
        </el-table-column>

        <el-table-column prop="reason" label="请假事由" />

        <el-table-column label="起止时间" width="320">
          <template #default="scope">
            {{ scope.row.startTime ? new Date(scope.row.startTime).toLocaleString() : '' }}
            <strong style="color: #409EFF; margin: 0 5px;">至</strong>
            {{ scope.row.endTime ? new Date(scope.row.endTime).toLocaleString() : '' }}
          </template>
        </el-table-column>

        <el-table-column prop="status" label="状态" width="100">
          <template #default="scope">
            <el-tag v-if="scope.row.status === 0" type="warning">待审批</el-tag>
            <el-tag v-else-if="scope.row.status === 1" type="success">已通过</el-tag>
            <el-tag v-else type="danger">已驳回</el-tag>
          </template>
        </el-table-column>

        <el-table-column prop="approverName" label="审批人" width="120">
          <template #default="scope">
            <span style="color: #999;">{{ scope.row.approverName || '--' }}</span>
          </template>
        </el-table-column>

        <el-table-column label="审批操作" width="180" v-if="currentUser.role === 'headmaster'">
          <template #default="scope">
            <template v-if="scope.row.status === 0">
              <el-button size="small" type="success" @click="handleApprove(scope.row.leaveId, 1)">同意</el-button>
              <el-button size="small" type="danger" @click="handleApprove(scope.row.leaveId, 2)">驳回</el-button>
            </template>
            <span v-else style="color: #ccc; font-size: 13px;">已处理</span>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="dialogVisible" title="填写请假单" width="400px">
      <el-form :model="form" label-width="80px">
        <el-form-item label="请假学生">
          <el-input v-model="childName" readonly placeholder="正在自动获取您的孩子信息..." style="font-weight: bold; --el-input-text-color: #303133; background-color: #f5f7fa;"></el-input>
        </el-form-item>
        <el-form-item label="起止时间">
          <el-date-picker v-model="form.timeRange" type="datetimerange" range-separator="至" start-placeholder="开始时间" end-placeholder="结束时间" style="width: 100%;" />
        </el-form-item>
        <el-form-item label="请假事由">
          <el-input v-model="form.reason" type="textarea" :rows="3" placeholder="详细说明请假原因(如：感冒发烧)"></el-input>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取 消</el-button>
        <el-button type="primary" @click="saveData">提 交</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import axios from 'axios'
import { ElMessage } from 'element-plus'

const tableData = ref([])
const dialogVisible = ref(false)
const currentUser = JSON.parse(localStorage.getItem('user') || '{}')

const form = reactive({ studentId: 1, timeRange: [], reason: '' })

const childName = ref('') //用来在表单上显示孩子姓名

//查询列表时，把自己的身份牌(role)和身份证号(userId)一起递过去
const fetchLeaves = async () => {
  try {
    const res = await axios.get(`http://localhost:8080/leave/list?role=${currentUser.role}&userId=${currentUser.userId}`)
    tableData.value = res.data
  } catch (error) {
    console.error('获取请假列表失败', error)
  }
}

onMounted(() => { fetchLeaves() })

//点击发起请假时，先去查孩子！
const handleAdd = async () => {
  try {
    // 根据当前登录家长的 userId 去查对应的学生
    const res = await axios.get(`http://localhost:8080/admin/student/findByParent?parentId=${currentUser.userId}`)

    if (res.data && res.data.length > 0) {
      // 查到了！自动把第一个孩子的 ID 塞进表单，把名字显示在页面上
      const myChild = res.data[0]
      form.studentId = myChild.studentId
      childName.value = myChild.name

      form.timeRange = []
      form.reason = ''
      dialogVisible.value = true // 数据准备好后，再弹出窗口
    } else {
      // 如果没查到（比如管理员还没给这个家长绑定孩子）
      ElMessage.warning('系统未找到您绑定的学生档案，请联系班主任进行绑定！')
    }
  } catch (error) {
    ElMessage.error('获取学生信息失败')
  }
}

const saveData = async () => {
  if (!form.timeRange || form.timeRange.length === 0) {
    ElMessage.warning('请选择起止时间！')
    return
  }
  try {
    await axios.post('http://localhost:8080/leave/save', {
      studentId: form.studentId,
      reason: form.reason,
      startTime: form.timeRange[0],
      endTime: form.timeRange[1]
    })
    ElMessage.success('请假单提交成功')
    dialogVisible.value = false
    fetchLeaves()
  } catch (error) {
    ElMessage.error('提交失败')
  }
}

// 🌟 新增：班主任点击审批按钮的方法
const handleApprove = async (leaveId, status) => {
  try {
    await axios.post('http://localhost:8080/leave/approve', {
      leaveId: leaveId,
      status: status,
      approverId: currentUser.userId // 🌟 把当前登录的班主任 ID 传过去，留下证据！
    })
    ElMessage.success(status === 1 ? '已同意该请假' : '已驳回该请假')
    fetchLeaves() // 刷新列表，状态立刻改变
  } catch (error) {
    ElMessage.error('审批操作失败')
  }
}
</script>

<style scoped>
.card-header { display: flex; justify-content: space-between; align-items: center; font-weight: bold; }
</style>