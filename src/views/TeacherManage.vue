<template>
  <div>
    <el-card>
      <template #header>
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <span style="font-weight: bold;">👨‍🏫 教师账号管理</span>
          <el-button type="primary" @click="handleAdd">新增教师</el-button>
        </div>
      </template>

      <el-table :data="tableData" style="width: 100%" border stripe>
        <el-table-column type="index" label="序号" width="80" align="center" />
        <el-table-column prop="name" label="姓名" />
        <el-table-column prop="subject" label="教学科目">
          <template #default="scope">
            <el-tag type="info" v-if="scope.row.subject">{{ scope.row.subject }}</el-tag>
            <span v-else>--</span>
          </template>
        </el-table-column>
        <el-table-column prop="phone" label="手机号(登录账号)" />
        <el-table-column prop="password" label="登录密码" />
        <el-table-column prop="role" label="系统角色">
          <template #default="scope">
            <el-tag :type="scope.row.role === 'headmaster' ? 'danger' : 'success'">
              {{ scope.row.role === 'headmaster' ? '班主任' : '普通教师' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="180">
          <template #default="scope">
            <el-button size="small" @click="handleEdit(scope.row)">编辑</el-button>
            <el-button size="small" type="danger" @click="handleDelete(scope.row.teacherId)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="dialogVisible" :title="form.teacherId ? '编辑教师' : '新增教师'" width="400px">
      <el-form :model="form" label-width="80px">
        <el-form-item label="姓名">
          <el-input v-model="form.name" placeholder="如：王老师"></el-input>
        </el-form-item>
        <el-form-item label="手机号">
          <el-input v-model="form.phone" placeholder="将作为登录账号"></el-input>
        </el-form-item>
        <el-form-item label="密码">
          <el-input v-model="form.password" placeholder="设置初始密码"></el-input>
        </el-form-item>
        <el-form-item label="角色权限">
          <el-radio-group v-model="form.role">
            <el-radio label="teacher">普通教师</el-radio>
            <el-radio label="headmaster">班主任</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="教学科目">
          <el-select v-model="form.subject" placeholder="请选择教学科目" style="width: 100%;">
            <el-option label="语文" value="语文" />
            <el-option label="数学" value="数学" />
            <el-option label="英语" value="英语" />
            <el-option label="物理" value="物理" />
            <el-option label="历史" value="历史" />
            <el-option label="化学" value="化学" />
            <el-option label="生物" value="生物" />
            <el-option label="地理" value="地理" />
            <el-option label="政治" value="政治" />
          </el-select>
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
const dialogVisible = ref(false)
const form = reactive({ teacherId: null, name: '', phone: '', password: '', role: 'teacher', subject: '' })

const fetchList = async () => {
  try {
    const res = await axios.get('http://localhost:8080/admin/teacher/list')
    tableData.value = res.data
  } catch (error) {
    console.error('获取列表失败', error)
  }
}

onMounted(() => { fetchList() })

const handleAdd = () => {
  Object.assign(form, { teacherId: null, name: '', phone: '', password: '', role: 'teacher', subject: '' })
  dialogVisible.value = true
}

const handleEdit = (row) => {
  Object.assign(form, row)
  dialogVisible.value = true
}

const saveData = async () => {
  try {
    await axios.post('http://localhost:8080/admin/teacher/save', form)
    ElMessage.success('保存成功')
    dialogVisible.value = false
    fetchList()
  } catch (error) {
    ElMessage.error('保存失败')
  }
}

const handleDelete = (id) => {
  ElMessageBox.confirm('确定要删除这位教师吗？', '警告', { type: 'warning' }).then(async () => {
    try {
      await axios.delete(`http://localhost:8080/admin/teacher/delete/${id}`)
      ElMessage.success('删除成功')
      fetchList()
    } catch (error) {}
  }).catch(() => {})
}
</script>