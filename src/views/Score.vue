<template>
  <div class="score-container">

    <template v-if="canManage">

      <el-card v-if="currentView === 'examList'" class="box-card" shadow="never">
        <template #header>
          <div class="card-header">
            <div class="header-left">
              <el-icon class="header-icon"><DataAnalysis /></el-icon>
              <span class="header-title">考试场次管理</span>
            </div>
            <el-button type="primary" class="standard-btn" icon="Plus" @click="handleCreateExam">新建考试场次</el-button>
          </div>
        </template>

        <el-table :data="examList" style="width: 100%" border stripe>
          <el-table-column type="index" label="序号" width="80" align="center" />
          <el-table-column prop="examName" label="考试名称" min-width="250">
            <template #default="scope">
              <span class="exam-name-text">{{ scope.row.examName }}</span>
            </template>
          </el-table-column>

          <el-table-column prop="studentCount" label="已录入学生数" min-width="150" align="center">
            <template #default="scope">
              <el-tag type="info">{{ scope.row.studentCount }} 人</el-tag>
            </template>
          </el-table-column>

          <el-table-column label="操作" width="220" align="center">
            <template #default="scope">
              <el-button size="small" type="success" plain class="standard-btn" @click="goToDetail(scope.row.examName)">管理成绩</el-button>
              <el-button size="small" type="danger" plain class="standard-btn" @click="handleDeleteExam(scope.row.examName)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-card>

      <el-card v-else-if="currentView === 'scoreDetail'" class="box-card" shadow="never">
        <template #header>
          <div class="card-header">
            <div class="header-left">
              <el-button icon="ArrowLeft" class="standard-btn" @click="currentView = 'examList'">返回</el-button>
              <span class="header-title" style="margin-left: 15px;">{{ selectedExam }} - 成绩台账</span>
            </div>

            <div class="header-right">
              <el-select v-model="selectedClass" placeholder="请先选择要管理的班级" style="width: 200px; margin-right: 15px;">
                <el-option v-for="c in classList" :key="c.classId" :label="c.className" :value="c.classId"/>
              </el-select>

              <el-button type="success" class="standard-btn" :disabled="!selectedClass" @click="handleExportExcel">导出成绩</el-button>

              <el-button type="warning" class="standard-btn" :disabled="!selectedClass" @click="triggerImportExcel">导入成绩</el-button>

              <input ref="excelInputRef" type="file" accept=".xlsx,.xls" style="display: none" @change="handleImportExcel"/>

              <el-button type="primary" class="standard-btn" :disabled="!selectedClass" @click="handleAddScore">手动录入</el-button>
            </div>
          </div>
        </template>

        <el-empty v-if="!selectedClass" description="请在右上角选择具体班级以查看和管理成绩" />

        <el-table v-else :data="sortedClassScores" style="width: 100%" border stripe height="calc(100vh - 250px)">
          <el-table-column type="index" label="排名" width="80" align="center" fixed="left">
            <template #default="scope">
              <span v-if="scope.$index === 0" class="rank-badge rank-1">1</span>
              <span v-else-if="scope.$index === 1" class="rank-badge rank-2">2</span>
              <span v-else-if="scope.$index === 2" class="rank-badge rank-3">3</span>
              <span v-else>{{ scope.$index + 1 }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="studentName" label="学生姓名" min-width="110" fixed="left">
            <template #default="scope"><span style="font-weight: bold; color: #303133;">{{ scope.row.studentName }}</span></template>
          </el-table-column>

          <el-table-column v-for="sub in allSubjects" :key="sub" :label="sub" min-width="85" align="center">
            <template #default="scope">
              <span :style="{ color: getScoreColor(scope.row.scores[sub]) }">
                {{ scope.row.scores[sub] !== undefined ? scope.row.scores[sub] : '-' }}
              </span>
            </template>
          </el-table-column>

          <el-table-column prop="totalScore" label="总分" min-width="100" align="center" fixed="right">
            <template #default="scope">
              <span class="total-score-text">{{ scope.row.totalScore }}</span>
            </template>
          </el-table-column>

          <el-table-column label="操作" width="180" align="center" fixed="right">
            <template #default="scope">
              <el-button size="small" type="primary" plain class="standard-btn" @click="handleEditScore(scope.row)">编辑</el-button>
              <el-button size="small" type="danger" plain class="standard-btn" @click="handleDeleteStudentScore(scope.row)">清空</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-card>
    </template>

    <template v-else>
      <div class="report-view">
        <el-card v-for="exam in parentExamReports" :key="exam.examName + exam.studentName" class="exam-card" shadow="never">

          <template #header>
            <div class="exam-title-container">
              <div class="exam-title">
                <el-icon class="header-icon"><Trophy /></el-icon>
                {{ exam.examName }} 成绩单
                <el-tag v-if="currentUser.role === 'parent'" size="small" type="info" style="margin-left: 10px;">学生: {{ exam.studentName }}</el-tag>
              </div>

              <div class="exam-summary">
                <span class="summary-label">总分:</span>
                <span class="summary-total">{{ exam.totalScore }}</span>
                <el-divider direction="vertical" />
                <span class="summary-label">对比上次:</span>

                <span v-if="exam.trend === null" class="trend-flat">无历史参照</span>
                <span v-else-if="exam.trend > 0" class="trend-up">
                  <el-icon><Top /></el-icon> 进步 {{ Math.abs(exam.trend) }} 分
                </span>
                <span v-else-if="exam.trend < 0" class="trend-down">
                  <el-icon><Bottom /></el-icon> 退步 {{ Math.abs(exam.trend) }} 分
                </span>
                <span v-else class="trend-flat">
                  <el-icon><Minus /></el-icon> 持平
                </span>
              </div>
            </div>
          </template>

          <el-row :gutter="30">
            <el-col :span="6" v-for="sub in exam.subjects" :key="sub.scoreId">
              <div class="subject-box">
                <div class="sub-name">{{ sub.subject }}</div>
                <el-progress type="dashboard" :percentage="Number(sub.score || 0) > 100 ? 100 : Number(sub.score || 0)" :color="getScoreColor(sub.score)" :width="120">
                  <template #default>
                    <div class="score-text" :style="{ color: getScoreColor(sub.score) }">
                      {{ sub.score != null ? sub.score + '分' : '缺考' }}
                    </div>
                  </template>
                </el-progress>
              </div>
            </el-col>
          </el-row>

        </el-card>
        <el-empty v-if="parentExamReports.length === 0" description="系统暂未查到相关成绩记录" />
      </div>
    </template>

    <el-dialog v-model="dialogVisible" :title="isEditMode ? '修改该生各科成绩' : '录入该生各科成绩'" width="650px" destroy-on-close>
      <el-form :model="form" label-width="90px">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="考试场次">
              <el-input v-model="form.examName" disabled />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="学生姓名">
              <el-select v-model="form.studentName" placeholder="请选择本班学生" :disabled="isEditMode" style="width: 100%;">
                <el-option v-for="stu in studentsInSelectedClass" :key="stu.studentId" :label="stu.name" :value="stu.name" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-divider content-position="left">各科成绩明细 <span class="divider-subtext">(未考/缺考请留空)</span></el-divider>
        <el-row :gutter="20">
          <el-col :span="8" v-for="sub in allSubjects" :key="sub">
            <el-form-item :label="sub" label-width="50px" style="margin-bottom: 15px;">
              <el-input-number v-model="form.batchScores[sub]" :min="0" :max="150" :precision="1" :controls="false" placeholder="未录入" style="width: 100%;" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <div class="dialog-footer-content">
          <span class="preview-text">预览总分：<span class="preview-number">{{ currentTotal }}</span></span>
          <div>
            <el-button class="standard-btn" @click="dialogVisible = false">取消</el-button>
            <el-button class="standard-btn" type="primary" :loading="loading" @click="saveData">提交保存</el-button>
          </div>
        </div>
      </template>
    </el-dialog>

  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import axios from 'axios'
import { ElMessage, ElMessageBox } from 'element-plus'
// 核心：引入 Element 官方箭头图标替代表情包
import { DataAnalysis, Trophy, Plus, ArrowLeft, Top, Bottom, Minus } from '@element-plus/icons-vue'

const currentUser = JSON.parse(localStorage.getItem('user') || '{}')
const canManage = computed(() => ['admin', 'department', 'leadership', 'headmaster', 'teacher'].includes(currentUser.role))

const rawScores = ref([])
const classList = ref([])
const allStudents = ref([])
const customExams = ref([])
const allSubjects = ['语文', '数学', '英语', '物理', '化学', '生物', '政治', '历史', '地理']

const currentView = ref('examList')
const selectedExam = ref('')
const selectedClass = ref(null)
const excelInputRef = ref(null)

const dialogVisible = ref(false)
const isEditMode = ref(false)
const loading = ref(false)
const form = reactive({ examName: '', studentName: '', batchScores: {}, originalRecords: [] })

const fetchList = async () => {
  try {
    //正确读取 localStorage 中的 userName 字段
    const params = {
      role: currentUser.role,
      userName: currentUser.userName || currentUser.name || '',
      userId: currentUser.userId
    }
    const res = await axios.get('http://localhost:8080/score/list', { params })
    rawScores.value = res.data.data || res.data || []
  } catch (error) {
    ElMessage.error('获取成绩数据失败')
  }
}

const fetchGlobalData = async () => {
  if (!canManage.value) return

  try {
    const classRes = await axios.get('http://localhost:8080/score/classes')
    classList.value = classRes.data.data || classRes.data || []
  } catch (error) {
    console.error('班级列表获取失败')
  }

  try {
    const stuRes = await axios.get('http://localhost:8080/score/students')
    allStudents.value = stuRes.data.data || stuRes.data || []
  } catch (error) {
    console.error('学生列表获取失败')
  }
}

onMounted(() => {
  fetchList()
  fetchGlobalData()
})

const examList = computed(() => {
  const map = {}
  customExams.value.forEach(exam => {
    map[exam] = new Set()
  })
  rawScores.value.forEach(item => {
    if (!map[item.examName]) map[item.examName] = new Set()
    if (item.studentName) {
      map[item.examName].add(item.studentName)
    }
  })

  return Object.keys(map).map(examName => ({
    examName,
    studentCount: map[examName].size
  }))
})

const studentsInSelectedClass = computed(() => {
  if (!selectedClass.value) return []
  return allStudents.value.filter(s => s.classId === selectedClass.value)
})

const sortedClassScores = computed(() => {
  if (!selectedExam.value || !selectedClass.value) return []

  const studentClassMap = {}
  allStudents.value.forEach(s => {
    studentClassMap[s.name] = s.classId
  })

  const targetScores = rawScores.value.filter(s => {
    const stuClassId = studentClassMap[s.studentName]
    return s.examName === selectedExam.value && stuClassId === selectedClass.value
  })

  const studentMap = {}
  targetScores.forEach(item => {
    if (!studentMap[item.studentName]) {
      studentMap[item.studentName] = {
        studentName: item.studentName,
        scores: {},
        totalScore: 0,
        originalRecords: []
      }
    }
    studentMap[item.studentName].scores[item.subject] = item.score
    studentMap[item.studentName].totalScore += (item.score || 0)
    studentMap[item.studentName].originalRecords.push(item)
  })

  return Object.values(studentMap).sort((a, b) => b.totalScore - a.totalScore)
})

// 核心优化：针对家长/学生端生成的复杂成绩进退报表
const parentExamReports = computed(() => {
  const groups = {}

  // 1. 按 "考试场次 + 学生" 进行第一层聚合
  rawScores.value.forEach(item => {
    const key = `${item.examName}_${item.studentName}`
    if (!groups[key]) {
      groups[key] = {
        examName: item.examName,
        studentName: item.studentName,
        subjects: [],
        totalScore: 0,
        // 以该次考试第一条成绩录入的时间作为排序依据
        earliestTime: item.createTime ? new Date(item.createTime).getTime() : 0
      }
    }
    groups[key].subjects.push(item)
    groups[key].totalScore += Number(item.score || 0)

    const itemTime = item.createTime ? new Date(item.createTime).getTime() : 0
    if (itemTime < groups[key].earliestTime) {
      groups[key].earliestTime = itemTime
    }
  })

  // 2. 将数据按 "学生" 进行分类，分别计算每个学生的纵向成长轨迹
  const studentGroups = {}
  Object.values(groups).forEach(examObj => {
    if (!studentGroups[examObj.studentName]) studentGroups[examObj.studentName] = []
    studentGroups[examObj.studentName].push(examObj)
  })

  const finalReports = []

  // 3. 计算进退差值 (当前总分 - 上次总分)
  for (const stuName in studentGroups) {
    // 按时间顺序（从旧到新）排列该学生的历次考试
    const stuExams = studentGroups[stuName].sort((a, b) => a.earliestTime - b.earliestTime)

    stuExams.forEach((exam, index) => {
      if (index === 0) {
        exam.trend = null // 第一次考试，无历史参照
      } else {
        exam.trend = exam.totalScore - stuExams[index - 1].totalScore
      }
      finalReports.push(exam)
    })
  }

  // 4. 返回最终结果并按时间倒序排列（最新考试显示在最上面）
  return finalReports.sort((a, b) => b.earliestTime - a.earliestTime)
})

const currentTotal = computed(() => {
  return Object.values(form.batchScores).reduce((sum, score) => sum + (Number(score) || 0), 0)
})

const getScoreColor = (score) => {
  const num = Number(score || 0)
  if (num >= 90) return '#67C23A'
  if (num >= 80) return '#409EFF'
  if (num >= 60) return '#E6A23C'
  return '#F56C6C'
}

const handleCreateExam = () => {
  ElMessageBox.prompt('请输入新的考试名称', '新建考试场次', {
    confirmButtonText: '创建并录入', cancelButtonText: '取消',
  }).then(({ value }) => {
    if (value && value.trim()) {
      const examName = value.trim()
      if (!customExams.value.includes(examName)) {
        customExams.value.push(examName)
      }
      selectedExam.value = examName
      currentView.value = 'scoreDetail'
      selectedClass.value = null
    }
  }).catch(() => {})
}

const goToDetail = (examName) => {
  selectedExam.value = examName
  currentView.value = 'scoreDetail'
  if (currentUser.role === 'headmaster' && currentUser.classId) {
    selectedClass.value = currentUser.classId
  } else {
    selectedClass.value = null
  }
}

const handleDeleteExam = (examName) => {
  ElMessageBox.confirm(`确认删除考试 "${examName}" 及该场次下所有成绩记录吗？`, '危险操作', { type: 'error' }).then(async () => {
    try {
      const idsToDelete = rawScores.value.filter(s => s.examName === examName).map(s => s.scoreId)
      if (idsToDelete.length > 0) {
        await Promise.all(idsToDelete.map(id => axios.delete(`http://localhost:8080/score/delete/${id}`)))
      }
      customExams.value = customExams.value.filter(e => e !== examName)
      ElMessage.success('场次及关联成绩已全部删除')
      fetchList()
    } catch (e) {
      ElMessage.error('删除失败，请检查网络')
    }
  }).catch(() => {})
}

const handleAddScore = () => {
  isEditMode.value = false
  form.examName = selectedExam.value
  form.studentName = ''
  form.batchScores = {}
  allSubjects.forEach(s => form.batchScores[s] = undefined)
  form.originalRecords = []
  dialogVisible.value = true
}

const handleEditScore = (row) => {
  isEditMode.value = true
  form.examName = selectedExam.value
  form.studentName = row.studentName
  form.batchScores = { ...row.scores }
  form.originalRecords = row.originalRecords
  dialogVisible.value = true
}

const saveData = async () => {
  if (!form.studentName || !form.studentName.trim()) {
    return ElMessage.warning('必须选择学生姓名')
  }

  loading.value = true
  try {
    const submitList = []
    for (const sub of allSubjects) {
      const val = form.batchScores[sub]
      if (val !== null && val !== undefined && val !== '') {
        const existRecord = form.originalRecords.find(r => r.subject === sub)
        submitList.push({
          scoreId: existRecord ? existRecord.scoreId : null,
          examName: form.examName,
          studentName: form.studentName,
          subject: sub,
          score: Number(val)
        })
      }
    }

    if (submitList.length === 0) {
      loading.value = false
      return ElMessage.warning('请至少录入一门科目的成绩')
    }

    const res = await axios.post('http://localhost:8080/score/saveBatch', submitList)
    if (res.data && res.data.code === 200) {
      ElMessage.success('保存成功')
      dialogVisible.value = false
      fetchList()
    } else {
      ElMessage.error(res.data.msg || '保存失败')
    }
  } catch (error) {
    ElMessage.error('服务器错误')
  } finally {
    loading.value = false
  }
}

const handleDeleteStudentScore = (row) => {
  ElMessageBox.confirm(`确认清空该生的所有成绩吗？`, '危险操作', { type: 'error' }).then(async () => {
    try {
      const ids = row.originalRecords.map(r => r.scoreId)
      await Promise.all(ids.map(id => axios.delete(`http://localhost:8080/score/delete/${id}`)))
      ElMessage.success('成绩已清空')
      fetchList()
    } catch (e) {
      ElMessage.error('删除失败')
    }
  }).catch(() => {})
}

// 导出当前考试、当前班级的成绩 Excel
const handleExportExcel = async () => {
  if (!selectedExam.value) {
    return ElMessage.warning('请先选择考试场次')
  }

  if (!selectedClass.value) {
    return ElMessage.warning('请先选择班级')
  }

  try {
    const res = await axios.get('http://localhost:8080/score/export', {
      params: {
        examName: selectedExam.value,
        classId: selectedClass.value
      },
      responseType: 'blob'
    })

    const blob = new Blob([res.data], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    })

    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')

    const classObj = classList.value.find(c => c.classId === selectedClass.value)
    const className = classObj ? classObj.className : '班级'

    link.href = url
    link.download = `${selectedExam.value}-${className}-成绩表.xlsx`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    window.URL.revokeObjectURL(url)
    ElMessage.success('成绩表导出成功')
  } catch (error) {
    console.error(error)
    ElMessage.error('导出失败，请检查后端接口是否正常')
  }
}

// 点击“导入Excel”按钮后，打开文件选择窗口
const triggerImportExcel = () => {
  if (!selectedExam.value) {
    return ElMessage.warning('请先选择考试场次')
  }

  if (!selectedClass.value) {
    return ElMessage.warning('请先选择班级')
  }

  excelInputRef.value && excelInputRef.value.click()
}

// 导入 Excel 文件
const handleImportExcel = async (event) => {
  const file = event.target.files[0]

  if (!file) {
    return
  }

  const fileName = file.name.toLowerCase()
  if (!fileName.endsWith('.xlsx') && !fileName.endsWith('.xls')) {
    event.target.value = ''
    return ElMessage.warning('请上传 Excel 文件')
  }

  const formData = new FormData()
  formData.append('file', file)
  formData.append('examName', selectedExam.value)

  try {
    const res = await axios.post('http://localhost:8080/score/import', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })

    if (res.data && res.data.code === 200) {
      ElMessage.success(res.data.msg || '成绩导入成功')
      await fetchList()
    } else {
      ElMessage.error(res.data.msg || '成绩导入失败')
    }
  } catch (error) {
    console.error(error)
    ElMessage.error('导入失败，请检查 Excel 格式或后端接口')
  } finally {
    event.target.value = ''
  }
}
</script>

<style scoped>
.score-container { padding: 15px; background-color: #f5f7fa; min-height: calc(100vh - 60px); }

/* 原生 Flex 布局对齐 */
.card-header { display: flex; justify-content: space-between; align-items: center; }
.header-left, .header-right { display: flex; align-items: center; }
.header-icon { font-size: 18px; margin-right: 8px; color: #303133; }
.header-title { font-size: 16px; font-weight: bold; color: #303133; }

.standard-btn {
  display: inline-flex; align-items: center; justify-content: center;
  height: 32px; line-height: 1; padding: 0 15px;
}

.exam-name-text { font-weight: bold; color: #409EFF; font-size: 15px; }

/* 企业级金属色排位徽章 */
.rank-badge {
  display: inline-block; width: 24px; height: 24px; line-height: 24px;
  border-radius: 4px; color: white; font-weight: bold; font-size: 13px;
}
.rank-1 { background-color: #D4AF37; }
.rank-2 { background-color: #A3A8B1; }
.rank-3 { background-color: #CD7F32; }

.total-score-text { font-weight: bold; color: #F56C6C; font-size: 16px; }

/* 成绩单（家长视图）全新样式结构 */
.exam-card { margin-bottom: 25px; border-radius: 8px; border: 1px solid #ebeef5; }
.exam-title-container { display: flex; justify-content: space-between; align-items: center; width: 100%; }
.exam-title { font-size: 16px; font-weight: bold; color: #303133; display: flex; align-items: center; }
.exam-summary { display: flex; align-items: center; font-size: 14px; }
.summary-label { color: #909399; margin-right: 8px; }
.summary-total { font-size: 18px; font-weight: bold; color: #409EFF; margin-right: 15px; }

/* 历史进退对比组件 */
.trend-up { display: inline-flex; align-items: center; font-weight: bold; color: #67C23A; }
.trend-down { display: inline-flex; align-items: center; font-weight: bold; color: #F56C6C; }
.trend-flat { display: inline-flex; align-items: center; font-weight: normal; color: #909399; }
.trend-up .el-icon, .trend-down .el-icon, .trend-flat .el-icon { margin-right: 4px; font-size: 16px; font-weight: bold; }

.subject-box { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 20px; background-color: #fafafa; border-radius: 8px; transition: transform 0.2s; }
.subject-box:hover { transform: translateY(-3px); box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
.sub-name { font-size: 15px; font-weight: bold; color: #606266; margin-bottom: 15px; }
.score-text { font-size: 22px; font-weight: bold; }
.student-label { font-size: 13px; color: #909399; margin-top: 5px; }

.divider-subtext { font-size: 12px; color: #909399; }
.dialog-footer-content { display: flex; justify-content: space-between; align-items: center; width: 100%; }
.preview-text { color: #606266; }
.preview-number { color: #F56C6C; font-size: 18px; font-weight: bold; margin-left: 5px; }
</style>