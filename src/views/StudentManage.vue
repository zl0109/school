<template>
  <div class="student-container">
    <el-card class="box-card flat-card" shadow="never">
      <template #header>
        <div class="card-header">
          <span class="header-title">
            <el-icon class="title-icon"><User /></el-icon>
            学生档案管理
          </span>

          <div class="action-group">
            <el-input
                v-model="searchKeyword"
                placeholder="输入姓名或学号查找"
                clearable
                class="flat-input search-input"
                @clear="fetchList"
            />
            <el-button type="primary" class="flat-btn" @click="handleSearch">
              <el-icon><Search /></el-icon> 查找
            </el-button>
            <el-button type="primary" plain class="flat-btn" @click="handleAdd">
              <el-icon><Plus /></el-icon> 录入新生
            </el-button>

            <el-button type="success" plain class="flat-btn" @click="handleExport">
              <el-icon><Download /></el-icon> 导出名单
            </el-button>

            <el-upload
                action="http://localhost:8080/admin/student/import"
                :show-file-list="false"
                :on-success="handleImportSuccess"
                :on-error="handleImportError"
                accept=".xlsx, .xls"
                class="upload-inline"
            >
              <el-button type="warning" plain class="flat-btn">
                <el-icon><Upload /></el-icon> 批量导入
              </el-button>
            </el-upload>
          </div>
        </div>
      </template>

      <el-table :data="tableData" style="width: 100%" border stripe class="flat-table">
        <el-table-column type="index" label="序号" width="80" align="center" />
        <el-table-column prop="studentNo" label="学号(登录账号)" min-width="150" />
        <el-table-column prop="name" label="姓名" min-width="120" />
        <el-table-column prop="password" label="登录密码" min-width="120" />

        <el-table-column label="所在班级" min-width="150" align="center">
          <template #default="scope">
            <span :class="['status-tag', scope.row.classId ? 'primary' : 'info']">
              {{ scope.row.className || '暂未分班' }}
            </span>
          </template>
        </el-table-column>

        <el-table-column label="绑定家长" min-width="180" align="center">
          <template #default="scope">
            <span :class="['status-tag', scope.row.parentId ? 'success' : 'info']">
              {{ scope.row.parentName || '未绑定' }}
            </span>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="180" fixed="right" align="center">
          <template #default="scope">
            <el-button size="small" type="primary" plain class="flat-btn" @click="handleEdit(scope.row)">编辑</el-button>
            <el-button size="small" type="danger" plain class="flat-btn" @click="handleDelete(scope.row.studentId)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="dialogVisible" :title="form.studentId ? '编辑学生信息' : '录入新生'" width="450px" class="modern-dialog" destroy-on-close>
      <el-form :model="form" label-width="90px">
        <el-form-item label="学号">
          <el-input v-model="form.studentNo" placeholder="如：20260101" class="flat-input"></el-input>
        </el-form-item>
        <el-form-item label="姓名">
          <el-input v-model="form.name" placeholder="请输入学生姓名" class="flat-input"></el-input>
        </el-form-item>
        <el-form-item label="登录密码">
          <el-input v-model="form.password" placeholder="默认 123456" class="flat-input"></el-input>
        </el-form-item>
        <el-form-item label="分配班级">
          <el-select v-model="form.classId" placeholder="请选择所属班级" style="width: 100%;" class="flat-input">
            <el-option
                v-for="c in classList"
                :key="c.classId"
                :label="c.className"
                :value="c.classId"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="家长ID">
          <el-input v-model="form.parentId" placeholder="暂时可不填" class="flat-input"></el-input>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button class="flat-btn" @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" class="flat-btn" @click="saveData">确认保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import axios from 'axios'
import { ElMessage, ElMessageBox } from 'element-plus'
// 🌟 引入所需的图标
import { User, Search, Plus, Download, Upload } from '@element-plus/icons-vue'

const tableData = ref([])
const classList = ref([])
const dialogVisible = ref(false)
const searchKeyword = ref('')
const form = reactive({ studentId: null, studentNo: '', name: '', password: '123456', classId: 1, parentId: null })

const fetchList = async () => {
  try {
    const res = await axios.get('http://localhost:8080/admin/student/list')
    tableData.value = res.data

    const classRes = await axios.get('http://localhost:8080/admin/class/list')
    classList.value = classRes.data
  } catch (error) {
    console.error('获取列表失败', error)
  }
}

const handleSearch = async () => {
  try {
    const res = await axios.get(`http://localhost:8080/admin/student/search?keyword=${searchKeyword.value}`)
    tableData.value = res.data
    if(res.data.length === 0) ElMessage.warning('未找到相关学生记录')
  } catch (error) {
    ElMessage.error('搜索失败')
  }
}

onMounted(() => { fetchList() })

const handleAdd = () => {
  Object.assign(form, { studentId: null, studentNo: '', name: '', password: '123456', classId: 1, parentId: null })
  dialogVisible.value = true
}

const handleEdit = (row) => {
  Object.assign(form, row)
  dialogVisible.value = true
}

const saveData = async () => {
  try {
    await axios.post('http://localhost:8080/admin/student/save', form)
    ElMessage.success('保存成功')
    dialogVisible.value = false
    fetchList()
  } catch (error) {
    ElMessage.error('保存失败')
  }
}

const handleDelete = (id) => {
  ElMessageBox.confirm('确定删除该学生吗？', '警告', { type: 'warning' }).then(async () => {
    try {
      await axios.delete(`http://localhost:8080/admin/student/delete/${id}`)
      ElMessage.success('删除成功')
      fetchList()
    } catch (error) {}
  }).catch(() => {})
}

// ================= 🌟 核心新增：Excel 导入导出事件处理 =================

const handleExport = () => {
  // 直接利用浏览器机制，新开窗口请求后端导出接口，触发文件下载
  window.open('http://localhost:8080/admin/student/export')
}

const handleImportSuccess = (res) => {
  if (res.code === 200) {
    ElMessage.success(res.msg)
    fetchList() // 瞬间刷新表格，展示最新数据
  } else {
    ElMessage.error(res.msg || '导入失败，请检查文件格式')
  }
}

const handleImportError = () => {
  ElMessage.error('网络异常或服务器未响应，导入失败')
}
</script>

<style scoped>
/* ================= 极简扁平化企业级 UI ================= */
.student-container { padding: 15px; background-color: #f5f7fa; min-height: calc(100vh - 60px); }

.flat-card { border: 1px solid #ebeef5; border-radius: 4px; background-color: #ffffff; }
.card-header { display: flex; justify-content: space-between; align-items: center; }
.header-title { display: flex; align-items: center; font-weight: bold; font-size: 16px; color: #262626; }
.title-icon { margin-right: 8px; font-size: 18px; color: #1890ff; }

.action-group { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.upload-inline { display: inline-block; }

.flat-btn { border-radius: 2px; padding: 8px 15px; font-weight: 400; }
.search-input { width: 220px; }

.flat-input :deep(.el-input__wrapper) { border-radius: 2px; box-shadow: 0 0 0 1px #dcdfe6 inset; }
.flat-input :deep(.el-input__wrapper:focus), .flat-input :deep(.el-input__wrapper.is-focus) { box-shadow: 0 0 0 1px #1890ff inset; }

/* 纯CSS标签 */
.status-tag { display: inline-block; padding: 2px 10px; font-size: 12px; border-radius: 2px; font-weight: 500; border: 1px solid transparent;}
.status-tag.primary { background-color: #e6f7ff; border-color: #91d5ff; color: #1890ff; }
.status-tag.success { background-color: #f6ffed; border-color: #b7eb8f; color: #52c41a; }
.status-tag.info { background-color: #f5f5f5; border-color: #d9d9d9; color: #8c8c8c; }
</style>