<template>
  <div class="notice-container">
    <el-card class="box-card">
      <template #header>
        <div class="card-header">
          <el-tabs v-model="activeTab" class="custom-tabs">
            <el-tab-pane label="📢 校园通知" name="通知"></el-tab-pane>
            <el-tab-pane label="📚 班级作业" name="作业"></el-tab-pane>
          </el-tabs>

          <el-button v-if="canManage" type="primary" @click="handleAdd">
            发布新{{ activeTab }}
          </el-button>
        </div>
      </template>

      <div v-if="activeTab === '作业' && availableSubjects.length > 1" class="filter-bar">
        <span class="filter-label">科目分类：</span>
        <el-radio-group v-model="selectedSubject" size="small">
          <el-radio-button v-for="sub in availableSubjects" :key="sub" :label="sub">
            {{ sub }}
          </el-radio-button>
        </el-radio-group>
      </div>

      <el-table :data="filteredData" style="width: 100%" border stripe>
        <el-table-column label="类型" width="150">
          <template #default="scope">
            <el-tag :type="scope.row.type === '通知' ? 'primary' : 'success'">
              {{ scope.row.type }}
            </el-tag>
            <el-tag v-if="scope.row.type === '作业' && scope.row.subject" type="warning" style="margin-left: 6px;">
              {{ scope.row.subject }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column prop="title" label="标题" width="250" />

        <el-table-column prop="content" label="内容">
          <template #default="scope">
            <span class="content-preview">{{ scope.row.content }}</span>
          </template>
        </el-table-column>

        <el-table-column label="发布人" min-width="180">
          <template #default="scope">
            <div v-if="scope.row.publisherName">
              <span style="font-weight: bold; color: #409EFF;">
                {{ scope.row.publisherName }}
              </span>
              <span style="color: #909399; font-size: 13px; margin-left: 5px;">
                ({{ scope.row.publisherRole }}
                <template v-if="scope.row.publisherSubject">
                  - {{ scope.row.publisherSubject }}
                </template>)
              </span>
            </div>
            <span v-else style="color: #909399;">教务处发布</span>
          </template>
        </el-table-column>

        <el-table-column label="发布时间" width="180">
          <template #default="scope">
            <span style="color: #909399; font-size: 13px;">
              {{ scope.row.publishTime ? new Date(scope.row.publishTime).toLocaleString() : '未知时间' }}
            </span>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="150" v-if="canManage" align="center">
          <template #default="scope">
            <el-button size="small" type="warning" @click="handleEdit(scope.row)">编辑</el-button>
            <el-button size="small" type="danger" @click="handleDelete(scope.row.noticeId)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="dialogVisible" :title="form.noticeId ? `编辑${form.type}` : `发布新${activeTab}`" width="500px">
      <el-form :model="form" label-width="80px">
        <el-form-item label="标题">
          <el-input v-model="form.title" :placeholder="`请输入${activeTab}标题`"></el-input>
        </el-form-item>
        <el-form-item label="详细内容">
          <el-input v-model="form.content" type="textarea" :rows="6" :placeholder="`请输入具体的${activeTab}内容...`"></el-input>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveData">确认发布</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, watch } from 'vue'
import axios from 'axios'
import { ElMessage, ElMessageBox } from 'element-plus'

const currentUser = JSON.parse(localStorage.getItem('user') || '{}')
const canManage = computed(() => ['admin', 'headmaster', 'teacher'].includes(currentUser.role))

const activeTab = ref('通知')
const selectedSubject = ref('全部') // 当前选中的科目

const tableData = ref([])
const dialogVisible = ref(false)
const form = reactive({ noticeId: null, type: '', title: '', content: '', teacherId: null })

const fetchList = async () => {
  try {
    const res = await axios.get('http://localhost:8080/notice/list')
    // 强制按时间倒序排列，新发布的在最前面
    tableData.value = res.data.sort((a, b) => new Date(b.publishTime) - new Date(a.publishTime))
  } catch (error) {
    console.error('获取列表失败', error)
  }
}

onMounted(() => { fetchList() })

// 当切换顶部 Tab 时，自动重置科目筛选
watch(activeTab, () => {
  selectedSubject.value = '全部'
})

// 动态扫描所有作业，提取出有多少种不重复的科目
const availableSubjects = computed(() => {
  const homeworks = tableData.value.filter(item => item.type === '作业')
  const subs = homeworks.map(item => item.subject).filter(Boolean) // 过滤掉 null
  return ['全部', ...new Set(subs)] // 去重并加上“全部”选项
})

// Tab隔离 + 科目二次过滤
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
    teacherId: currentUser.role !== 'student' && currentUser.role !== 'parent' ? currentUser.userId : null
  })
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
.notice-container { padding: 10px; }
.card-header { display: flex; justify-content: space-between; align-items: center; }
.custom-tabs :deep(.el-tabs__header) { margin-bottom: 0; }
.custom-tabs :deep(.el-tabs__nav-wrap::after) { height: 0; }
.content-preview { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }

.filter-bar {
  margin-top: 15px;
  padding: 12px 20px;
  background-color: #f8f9fa;
  border-radius: 6px;
  display: flex;
  align-items: center;
  border-left: 4px solid #409EFF;
}
.filter-label {
  font-size: 14px;
  color: #606266;
  margin-right: 15px;
  font-weight: bold;
}
</style>