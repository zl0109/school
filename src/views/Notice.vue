<template>
  <div class="notice-container">
    <el-card class="box-card flat-card" shadow="never">
      <template #header>
        <div class="card-header">
          <el-tabs v-model="activeTab" class="custom-tabs">
            <el-tab-pane label="校园通知" name="通知"></el-tab-pane>
            <el-tab-pane v-if="!isDepartment" label="班级作业" name="作业"></el-tab-pane>
          </el-tabs>

          <el-button v-if="canManage" type="primary" class="flat-btn" @click="handleAdd">
            发布新{{ activeTab }}
          </el-button>
        </div>
      </template>

      <div v-if="activeTab === '作业' && availableSubjects.length > 1 && !isTeacherRole" class="filter-bar">
        <span class="filter-label">科目分类：</span>
        <el-radio-group v-model="selectedSubject" size="small" class="flat-radio">
          <el-radio-button v-for="sub in availableSubjects" :key="sub" :label="sub">
            {{ sub }}
          </el-radio-button>
        </el-radio-group>
      </div>

      <el-table :data="filteredData" style="width: 100%" border stripe @row-click="openDetail" class="clickable-table">
        <el-table-column label="类型" width="150">
          <template #default="scope">
            <span :class="['status-tag', scope.row.type === '通知' ? 'primary' : 'success']">
              {{ scope.row.type }}
            </span>
            <span v-if="scope.row.type === '作业' && scope.row.subject" class="status-tag warning" style="margin-left: 6px;">
              {{ scope.row.subject }}
            </span>
          </template>
        </el-table-column>

        <el-table-column prop="title" label="标题" min-width="250">
          <template #default="scope">
            <span class="task-title-text">{{ scope.row.title }}</span>
          </template>
        </el-table-column>

        <el-table-column label="发布人" min-width="180">
          <template #default="scope">
            <div v-if="scope.row.publisherName">
              <span style="font-weight: 500; color: #1890ff;">
                {{ scope.row.publisherName }}
              </span>
              <span style="color: #8c8c8c; font-size: 13px; margin-left: 5px;">
                ({{ scope.row.publisherRole }}
                <template v-if="scope.row.publisherSubject">
                  - {{ scope.row.publisherSubject }}
                </template>)
              </span>
            </div>
            <span v-else style="color: #8c8c8c;">教务处发布</span>
          </template>
        </el-table-column>

        <el-table-column label="发布时间" width="180">
          <template #default="scope">
            <span class="time-text">
              {{ scope.row.publishTime ? new Date(scope.row.publishTime).toLocaleString() : '未知时间' }}
            </span>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="150" v-if="canManage" align="center" fixed="right">
          <template #default="scope">
            <el-button size="small" type="warning" plain class="flat-btn" @click.stop="handleEdit(scope.row)">编辑</el-button>
            <el-button size="small" type="danger" plain class="flat-btn" @click.stop="handleDelete(scope.row.noticeId)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="dialogVisible" :title="form.noticeId ? `编辑${form.type}` : `发布新${activeTab}`" width="550px" class="modern-dialog">
      <el-form :model="form" label-width="80px">
        <el-form-item label="标题">
          <el-input v-model="form.title" :placeholder="`请输入${activeTab}标题`" class="flat-input"></el-input>
        </el-form-item>

        <el-form-item label="接收班级" v-if="!isDepartment" required>
          <el-select v-model="form.classId" placeholder="请选择要下发的班级" style="width: 100%;" class="flat-input">
            <el-option v-for="c in classList" :key="c.classId" :label="c.className" :value="c.classId" />
          </el-select>
        </el-form-item>

        <el-form-item label="接收范围" v-else>
          <el-input disabled value="全校公共通知" style="background-color: #f5f7fa; font-weight: bold;" class="flat-input" />
        </el-form-item>

        <el-form-item label="详细内容">
          <el-input v-model="form.content" type="textarea" :rows="6" :placeholder="`请输入具体的${activeTab}内容...`" class="flat-textarea"></el-input>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button class="flat-btn" @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" class="flat-btn" @click="saveData">确认发布</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="detailVisible" width="800px" top="5vh" :show-close="true" destroy-on-close class="modern-dialog">
      <div class="article-container">
        <h1 class="article-title">{{ detailData.title }}</h1>

        <div class="article-meta">
          <span>分类：校园{{ detailData.type }}</span>
          <span v-if="detailData.classId">接收班级：{{ getClassName(detailData.classId) }}</span>
          <span v-if="detailData.type === '作业' && detailData.subject">科目：{{ detailData.subject }}</span>
          <span>发布时间：{{ detailData.publishTime ? new Date(detailData.publishTime).toLocaleString() : '未知时间' }}</span>
          <span>发布来源：{{ detailData.publisherName || '教务处' }}</span>
        </div>

        <el-divider border-style="dashed" />

        <div class="article-content">
          <p>{{ detailData.content }}</p>
        </div>
      </div>
    </el-dialog>

  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, watch } from 'vue'
import axios from 'axios'
import { ElMessage, ElMessageBox } from 'element-plus'

const currentUser = JSON.parse(localStorage.getItem('user') || '{}')

const canManage = computed(() => ['admin','department', 'leadership', 'headmaster', 'teacher'].includes(currentUser.role))
const isDepartment = computed(() => ['admin', 'department', 'leadership'].includes(currentUser.role))
//当前登录的是否是老师/班主任角色
const isTeacherRole = computed(() => ['teacher', 'headmaster'].includes(currentUser.role))

const activeTab = ref('通知')
const selectedSubject = ref('全部')
const tableData = ref([])
const classList = ref([])

const dialogVisible = ref(false)
const form = reactive({ noticeId: null, type: '', title: '', content: '', teacherId: null, classId: null })

const detailVisible = ref(false)
const detailData = ref({})

const getClassName = (classId) => {
  const target = classList.value.find(c => c.classId === classId)
  return target ? target.className : `班级(${classId})`
}

const openDetail = (row) => {
  detailData.value = row
  detailVisible.value = true
}

const fetchClasses = async () => {
  try {
    if (isDepartment.value) {
      // 行政部门具备最高权限，直接拉取全校所有班级
      const res = await axios.get('http://localhost:8080/score/classes')
      classList.value = res.data.data || res.data || []
    } else if (isTeacherRole.value) {
      //核心沙盒拦截：如果是普通教师/班主任，调用之前的联系人接口，精确锁定他管理的班级！
      const res = await axios.get(`http://localhost:8080/chat/contacts?role=${currentUser.role}&userId=${currentUser.userId}`)
      const groups = res.data.groups || []
      // 从群聊数据中提取纯净的班级ID和班级名称
      classList.value = groups.map(g => ({
        classId: parseInt(g.id),
        className: g.name.replace(' 群聊', '')
      }))
    }
  } catch (error) {
    console.error('获取班级列表失败', error)
  }
}

const fetchList = async () => {
  try {
    const res = await axios.get('http://localhost:8080/notice/list', {
      params: {
        role: currentUser.role,
        userId: currentUser.userId,
        classId: currentUser.classId
      }
    })

    if (isDepartment.value) {
      tableData.value = res.data.filter(item => item.type !== '作业')
    } else {
      tableData.value = res.data
    }
  } catch (error) {
    console.error('获取列表失败', error)
  }
}

onMounted(() => {
  fetchClasses()
  fetchList()
})

watch(activeTab, () => {
  selectedSubject.value = '全部'
})

const availableSubjects = computed(() => {
  const homeworks = tableData.value.filter(item => item.type === '作业')
  const subs = homeworks.map(item => item.subject).filter(Boolean)
  return ['全部', ...new Set(subs)]
})

const filteredData = computed(() => {
  let data = tableData.value.filter(item => item.type === activeTab.value)

  if (activeTab.value === '作业' && selectedSubject.value !== '全部') {
    data = data.filter(item => item.subject === selectedSubject.value)
  }
  return data
})

const handleAdd = () => {
  Object.assign(form, {
    noticeId: null,
    type: activeTab.value,
    title: '',
    content: '',
    teacherId: !isDepartment.value ? currentUser.userId : null,
    classId: null
  })

  //如果该老师只教了 1 个班，自动帮他把下拉框填上，免去手动选择的麻烦
  if (classList.value.length === 1) {
    form.classId = classList.value[0].classId
  }

  dialogVisible.value = true
}

const handleEdit = (row) => {
  Object.assign(form, row)
  dialogVisible.value = true
}

const saveData = async () => {
  if (!form.title.trim() || !form.content.trim()) {
    ElMessage.warning('标题和内容不能为空！')
    return
  }
  if (!isDepartment.value && !form.classId) {
    ElMessage.warning(`请选择要下发${activeTab.value}的具体班级！`)
    return
  }

  try {
    form.type = activeTab.value
    await axios.post('http://localhost:8080/notice/save', form)
    ElMessage.success('操作成功')
    dialogVisible.value = false
    fetchList()
  } catch (error) {
    ElMessage.error('操作失败')
  }
}

const handleDelete = (id) => {
  ElMessageBox.confirm('确定要删除这条内容吗？', '危险操作', { type: 'warning' }).then(async () => {
    try {
      await axios.delete(`http://localhost:8080/notice/delete/${id}`)
      ElMessage.success('删除成功')
      fetchList()
    } catch (error) {}
  }).catch(() => {})
}
</script>

<style scoped>
.notice-container { padding: 15px; background-color: #f5f7fa; min-height: calc(100vh - 60px); }

.flat-card { border: 1px solid #ebeef5; border-radius: 4px; background-color: #ffffff; }
.card-header { display: flex; justify-content: space-between; align-items: center; }
.custom-tabs :deep(.el-tabs__header) { margin-bottom: 0; }
.custom-tabs :deep(.el-tabs__nav-wrap::after) { height: 0; }
.flat-btn { border-radius: 2px; padding: 8px 15px; font-weight: 400; }

.filter-bar {
  margin-top: 15px;
  padding: 12px 20px;
  background-color: #fafafa;
  border-radius: 4px;
  display: flex;
  align-items: center;
  border: 1px solid #f0f0f0;
}
.filter-label {
  font-size: 14px;
  color: #595959;
  margin-right: 15px;
  font-weight: 500;
}

.flat-radio :deep(.el-radio-button__inner) { border-radius: 2px; box-shadow: none !important; border: 1px solid #dcdfe6; }
.flat-radio :deep(.el-radio-button:first-child .el-radio-button__inner) { border-left: 1px solid #dcdfe6; }

.clickable-table :deep(.el-table__row) {
  cursor: pointer;
  transition: all 0.2s;
}
.clickable-table :deep(.el-table__row:hover > td) {
  background-color: #e6f7ff !important;
}

.task-title-text { font-weight: 500; color: #262626; }
.time-text { color: #8c8c8c; font-size: 13px; }

/* 纯CSS标签 */
.status-tag { display: inline-block; padding: 2px 8px; font-size: 12px; border-radius: 2px; font-weight: 500; border: 1px solid transparent;}
.status-tag.primary { background-color: #e6f7ff; border-color: #91d5ff; color: #1890ff; }
.status-tag.success { background-color: #f6ffed; border-color: #b7eb8f; color: #52c41a; }
.status-tag.warning { background-color: #fffbe6; border-color: #ffe58f; color: #fa8c16; }

.flat-input :deep(.el-input__wrapper) { border-radius: 2px; box-shadow: 0 0 0 1px #dcdfe6 inset; }
.flat-input :deep(.el-input__wrapper:focus) { box-shadow: 0 0 0 1px #1890ff inset; }
.flat-textarea :deep(.el-textarea__inner) { border-radius: 2px; box-shadow: 0 0 0 1px #dcdfe6 inset; }

.article-container {
  padding: 10px 30px 30px;
  background-color: #fff;
}
.article-title {
  text-align: center;
  color: #262626;
  font-size: 24px;
  font-weight: bold;
  letter-spacing: 1px;
  margin-bottom: 20px;
}
.article-meta {
  display: flex;
  justify-content: center;
  gap: 20px;
  color: #8c8c8c;
  font-size: 13px;
  margin-bottom: 10px;
}
.article-content {
  font-size: 15px;
  line-height: 1.8;
  color: #595959;
  white-space: pre-wrap;
  margin-top: 25px;
}
</style>