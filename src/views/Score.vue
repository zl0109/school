<template>
  <div class="score-container">

    <el-card v-if="canManage" class="box-card">
      <template #header>
        <div class="card-header">
          <span style="font-weight: bold; font-size: 16px;">学生成绩录入与管理</span>
          <el-button type="primary" @click="handleAdd">录入新成绩</el-button>
        </div>
      </template>

      <div class="filter-bar">
        <el-input v-model="filterExam" placeholder="按考试名称筛选 (如: 期末考试)" prefix-icon="Search" clearable style="width: 250px; margin-right: 15px;" />
        <el-input v-model="filterName" placeholder="按学生姓名搜索" prefix-icon="User" clearable style="width: 200px;" />
      </div>

      <el-table :data="filteredTableData" style="width: 100%" border stripe>
        <el-table-column type="index" label="序号" width="70" align="center" />
        <el-table-column prop="examName" label="考试名称" min-width="180">
          <template #default="scope"><el-tag type="info">{{ scope.row.examName }}</el-tag></template>
        </el-table-column>
        <el-table-column prop="subject" label="科目" min-width="100" />
        <el-table-column prop="studentName" label="学生姓名" min-width="120">
          <template #default="scope"><span style="font-weight: bold;">{{ scope.row.studentName }}</span></template>
        </el-table-column>
        <el-table-column prop="score" label="分数" min-width="100">
          <template #default="scope">
            <span :style="{ color: getScoreColor(scope.row.score), fontWeight: 'bold', fontSize: '16px' }">
              {{ scope.row.score }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="录入时间" min-width="160">
          <template #default="scope"><span style="color: #909399; font-size: 13px;">{{ formatDate(scope.row.createTime) }}</span></template>
        </el-table-column>
        <el-table-column label="操作" width="150" align="center" fixed="right">
          <template #default="scope">
            <el-button size="small" type="warning" @click="handleEdit(scope.row)">修改</el-button>
            <el-button size="small" type="danger" @click="handleDelete(scope.row.id || scope.row.scoreId)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <div v-else class="report-view">
      <el-card v-for="(subjects, examName) in groupedScores" :key="examName" class="exam-card">
        <template #header>
          <div class="exam-title">🏆 {{ examName }} 成绩单</div>
        </template>

        <el-row :gutter="30">
          <el-col :span="6" v-for="sub in subjects" :key="sub.id || sub.scoreId">
            <div class="subject-box">
              <div class="sub-name">{{ sub.subject }}</div>
              <el-progress
                  type="dashboard"
                  :percentage="Number(sub.score || 0) > 100 ? 100 : Number(sub.score || 0)"
                  :color="getScoreColor(sub.score)"
                  :width="120"
              >
                <template #default>
                  <div class="score-text" :style="{ color: getScoreColor(sub.score) }">
                    {{ sub.score != null ? sub.score + '分' : '未出分' }}
                  </div>
                  <div class="student-label">{{ sub.studentName }}</div>
                </template>
              </el-progress>
            </div>
          </el-col>
        </el-row>
      </el-card>

      <el-empty v-if="Object.keys(groupedScores).length === 0" description="暂无成绩记录"></el-empty>
    </div>

    <el-dialog v-model="dialogVisible" :title="isEditMode ? '修改单科成绩' : '批量录入学生成绩'" width="550px">
      <el-form :model="form" label-width="80px">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="考试名称">
              <el-input v-model="form.examName" placeholder="如: 2026期中考"></el-input>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="学生姓名">
              <el-input v-model="form.studentName" placeholder="如: 张三"></el-input>
            </el-form-item>
          </el-col>
        </el-row>

        <template v-if="isEditMode">
          <el-form-item label="修改科目">
            <el-input v-model="form.subject" disabled></el-input>
          </el-form-item>
          <el-form-item label="修改分数">
            <el-input-number v-model="form.score" :min="0" :max="150" :precision="1" style="width: 100%;"></el-input-number>
          </el-form-item>
        </template>

        <template v-else>
          <el-divider>各科成绩录入 <span style="font-size: 12px; color: #909399;">(未考/缺考的科目留空即可)</span></el-divider>
          <el-row :gutter="20">
            <el-col :span="8" v-for="sub in allSubjects" :key="sub">
              <el-form-item :label="sub" label-width="50px" style="margin-bottom: 15px;">
                <el-input-number
                    v-model="form.batchScores[sub]"
                    :min="0" :max="150" :precision="1"
                    :controls="false"
                    placeholder="未考"
                    style="width: 100%;"
                />
              </el-form-item>
            </el-col>
          </el-row>
        </template>
      </el-form>

      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="loading" @click="saveData">保存录入</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import axios from 'axios'
import { ElMessage, ElMessageBox } from 'element-plus'

const currentUser = JSON.parse(localStorage.getItem('user') || '{}')
const canManage = computed(() => ['admin', 'headmaster', 'teacher'].includes(currentUser.role))

const tableData = ref([])
const filterExam = ref('')
const filterName = ref('')
const dialogVisible = ref(false)
const loading = ref(false)

// 预设九大学科
const allSubjects = ['语文', '数学', '英语', '物理', '化学', '生物', '政治', '历史', '地理']

const form = reactive({
  id: null, scoreId: null, examName: '', subject: '', studentName: '', score: 0,
  batchScores: {}
})

const isEditMode = computed(() => !!(form.id || form.scoreId))

// 1. 核心数据获取
const fetchList = async () => {
  try {
    const params = {
      role: currentUser.role || '',
      userName: currentUser.userName || currentUser.name || '',
      userId: currentUser.userId || 0
    }
    const res = await axios.get('http://localhost:8080/score/list', { params })
    let dataArray = Array.isArray(res.data) ? res.data : (res.data.data || [])

    tableData.value = dataArray.sort((a, b) => {
      const timeA = a.createTime ? new Date(a.createTime).getTime() : 0;
      const timeB = b.createTime ? new Date(b.createTime).getTime() : 0;
      return timeB - timeA;
    })
  } catch (error) {
    console.error('💣 获取成绩彻底失败，详细原因：', error)
    ElMessage.error('获取成绩列表失败')
  }
}

onMounted(() => { fetchList() })

// 2. 教师/教务处视角核心逻辑
const filteredTableData = computed(() => {
  return tableData.value.filter(item => {
    const matchExam = filterExam.value ? (item.examName && item.examName.includes(filterExam.value)) : true
    const matchName = filterName.value ? (item.studentName && item.studentName.includes(filterName.value)) : true
    return matchExam && matchName
  })
})

const formatDate = (dateStr) => {
  if (!dateStr) return '未知时间'
  return new Date(dateStr).toLocaleString()
}

// 3. 家长/学生视角核心逻辑
const groupedScores = computed(() => {
  const groups = {}
  tableData.value.forEach(item => {
    if (!groups[item.examName]) groups[item.examName] = []
    groups[item.examName].push(item)
  })
  return groups
})

const getScoreColor = (score) => {
  const num = Number(score || 0)
  if (num >= 90) return '#67C23A'
  if (num >= 80) return '#409EFF'
  if (num >= 60) return '#E6A23C'
  return '#F56C6C'
}

//4. 增删改查操作
const handleAdd = () => {
  const emptyScores = {}
  allSubjects.forEach(s => emptyScores[s] = undefined)
  Object.assign(form, {
    id: null, scoreId: null,
    examName: filterExam.value || '',
    subject: '', studentName: '', score: 0,
    batchScores: emptyScores
  })
  dialogVisible.value = true
}

const handleEdit = (row) => {
  Object.assign(form, row)
  dialogVisible.value = true
}

const saveData = async () => {
  if (!form.examName || !form.studentName) {
    ElMessage.warning('考试名称和学生姓名必填！')
    return
  }

  loading.value = true
  try {
    let res;
    if (isEditMode.value) {
      res = await axios.post('http://localhost:8080/score/save', form)
    } else {
      const submitList = []
      for (const sub of allSubjects) {
        const val = form.batchScores[sub]
        if (val !== null && val !== undefined && val !== '') {
          submitList.push({
            examName: form.examName,
            studentName: form.studentName,
            subject: sub,
            score: Number(val)
          })
        }
      }

      if (submitList.length === 0) {
        ElMessage.warning('请至少录入一门科目的成绩！')
        loading.value = false
        return
      }
      res = await axios.post('http://localhost:8080/score/saveBatch', submitList)
    }

    if (res.data && res.data.code === 200) {
      ElMessage.success(res.data.msg || '成绩录入成功')
      dialogVisible.value = false
      fetchList()
    } else {
      ElMessage.error(res.data.msg || '保存失败，请检查数据')
    }

  } catch (error) {
    console.error(error)
    ElMessage.error('网络或服务器错误，保存失败')
  } finally {
    loading.value = false
  }
}

const handleDelete = (id) => {
  ElMessageBox.confirm('确定要删除这条成绩记录吗？', '警告', { type: 'warning' }).then(async () => {
    try {
      await axios.delete(`http://localhost:8080/score/delete/${id}`)
      ElMessage.success('删除成功')
      fetchList()
    } catch (error) {}
  }).catch(() => {})
}
</script>

<style scoped>
.score-container { padding: 10px; }
.card-header { display: flex; justify-content: space-between; align-items: center; }
.filter-bar { margin-bottom: 20px; display: flex; align-items: center; background-color: #f8f9fa; padding: 15px; border-radius: 8px; border-left: 4px solid #409EFF; }

/* 可视化成绩单样式 */
.exam-card { margin-bottom: 25px; border-radius: 10px; box-shadow: 0 4px 12px rgba(0,0,0,0.05); border: none; }
.exam-title { font-size: 18px; font-weight: bold; color: #303133; }
.subject-box { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 20px; background-color: #fafafa; border-radius: 12px; transition: transform 0.2s; }
.subject-box:hover { transform: translateY(-5px); box-shadow: 0 6px 16px rgba(0,0,0,0.08); }
.sub-name { font-size: 16px; font-weight: bold; color: #606266; margin-bottom: 15px; letter-spacing: 2px; }
.score-text { font-size: 24px; font-weight: bold; }
.student-label { font-size: 12px; color: #909399; margin-top: 5px; }
</style>