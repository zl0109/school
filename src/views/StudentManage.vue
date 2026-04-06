<template>
  <div>
    <el-card>
      <template #header>
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <span style="font-weight: bold;">🎓 学生档案管理</span>
          <div style="display: flex; gap: 10px;">
            <el-input v-model="searchKeyword" placeholder="输入姓名或学号查找" clearable style="width: 200px;" @clear="fetchList" />
            <el-button type="success" @click="handleSearch">🔍 查找</el-button>
            <el-button type="primary" @click="handleAdd">录入新生</el-button>
          </div>
        </div>
      </template>

      <el-table :data="tableData" style="width: 100%" border stripe>

        <el-table-column type="index" label="序号" width="80" align="center" />

        <el-table-column prop="studentNo" label="学号(登录账号)" min-width="150" />
        <el-table-column prop="name" label="姓名" min-width="120" />
        <el-table-column prop="password" label="登录密码" min-width="120" />

        <el-table-column label="所在班级" min-width="150">
          <template #default="scope">
            <el-tag :type="scope.row.classId ? 'primary' : 'info'">
              {{ scope.row.className || '暂未分班' }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="绑定家长" min-width="180">
          <template #default="scope">
            <el-tag :type="scope.row.parentId ? 'success' : 'info'">
              {{ scope.row.parentName || '未绑定' }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="180" fixed="right" align="center">
          <template #default="scope">
            <el-button size="small" @click="handleEdit(scope.row)">编辑</el-button>
            <el-button size="small" type="danger" @click="handleDelete(scope.row.studentId)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="dialogVisible" :title="form.studentId ? '编辑学生信息' : '录入新生'" width="400px">
      <el-form :model="form" label-width="100px">
        <el-form-item label="学号">
          <el-input v-model="form.studentNo" placeholder="如：20260101"></el-input>
        </el-form-item>
        <el-form-item label="姓名">
          <el-input v-model="form.name" placeholder="请输入学生姓名"></el-input>
        </el-form-item>
        <el-form-item label="登录密码">
          <el-input v-model="form.password" placeholder="默认 123456"></el-input>
        </el-form-item>
        <el-form-item label="分配班级">
          <el-select v-model="form.classId" placeholder="请选择所属班级" style="width: 100%;">
            <el-option
                v-for="c in classList"
                :key="c.classId"
                :label="c.className"
                :value="c.classId"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="家长ID">
          <el-input v-model="form.parentId" placeholder="暂时可不填"></el-input>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveData">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import axios from 'axios'
import { ElMessage, ElMessageBox } from 'element-plus'

const tableData = ref([])
const classList = ref([]) //存放班级列表供下拉框使用
const dialogVisible = ref(false)
const searchKeyword = ref('') // 绑定的搜索词
const form = reactive({ studentId: null, studentNo: '', name: '', password: '123456', classId: 1, parentId: null })

const fetchList = async () => {
  try {
    const res = await axios.get('http://localhost:8080/admin/student/list')
    tableData.value = res.data

    //顺便把班级列表也拉取下来
    const classRes = await axios.get('http://localhost:8080/admin/class/list')
    classList.value = classRes.data
  } catch (error) {
    console.error('获取列表失败', error)
  }
}

//调用后端的搜索接口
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
</script>