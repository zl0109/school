<template>
  <div>
    <el-card>
      <template #header>
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <span style="font-weight: bold;">部门账号管理 (仅管理中心可见)</span>
          <el-button type="primary" @click="handleAdd">新增部门账号</el-button>
        </div>
      </template>

      <el-table :data="tableData" style="width: 100%" border stripe>
        <el-table-column type="index" label="序号" width="80" align="center" />
        <el-table-column prop="name" label="姓名/称呼" min-width="120" />

        <el-table-column prop="position" label="职务身份" min-width="120">
          <template #default="scope">
            <el-tag :type="scope.row.deptType === 'center' ? 'danger' : 'warning'">
              {{ scope.row.position || (scope.row.deptType === 'center' ? '超级管理员' : '科员') }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column prop="username" label="登录账号" min-width="150" />
        <el-table-column prop="password" label="登录密码" min-width="150" />

        <el-table-column label="所属部门" min-width="150">
          <template #default="scope">
            <el-tag :type="scope.row.deptType === 'center' ? 'danger' : 'primary'">
              {{ scope.row.deptType === 'center' ? '管理中心 (超管)' : '教务处' }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="180" align="center" fixed="right">
          <template #default="scope">
            <el-button size="small" @click="handleEdit(scope.row)">编辑</el-button>
            <el-button
                size="small"
                type="danger"
                @click="handleDelete(scope.row.adminId)"
                :disabled="scope.row.deptType === 'center'"
            >删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="dialogVisible" :title="form.adminId ? '编辑部门账号' : '新增部门账号'" width="450px">
      <el-form :model="form" label-width="90px">
        <el-form-item label="姓名/称呼">
          <el-input v-model="form.name" placeholder="如：李主任"></el-input>
        </el-form-item>
        <el-form-item label="登录账号">
          <el-input v-model="form.username" placeholder="设置登录账号"></el-input>
        </el-form-item>
        <el-form-item label="初始密码">
          <el-input v-model="form.password" placeholder="设置初始密码"></el-input>
        </el-form-item>

        <el-form-item label="所属部门">
          <el-radio-group v-model="form.deptType">
            <el-radio label="academic">教务处</el-radio>
            <el-radio label="center">管理中心</el-radio>
          </el-radio-group>
        </el-form-item>

        <el-form-item label="职务身份" v-if="form.deptType === 'academic'">
          <el-radio-group v-model="form.position">
            <el-radio label="主任">主任</el-radio>
            <el-radio label="副主任">副主任</el-radio>
            <el-radio label="科员">科员</el-radio>
          </el-radio-group>
        </el-form-item>

      </el-form>

      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveData">保存配置</el-button>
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

//  这里新增了 position: '科员' 作为默认值
const form = reactive({ adminId: null, name: '', username: '', password: '', deptType: 'academic', position: '科员' })

const fetchData = async () => {
  try {
    const res = await axios.get('http://localhost:8080/admin/dept/list')
    tableData.value = res.data
  } catch (error) {
    console.error('获取数据失败', error)
  }
}

onMounted(() => { fetchData() })

const handleAdd = () => {
  // 这里也新增了 position: '科员' 作为每次点开新增弹窗的默认值
  Object.assign(form, { adminId: null, name: '', username: '', password: '', deptType: 'academic', position: '科员' })
  dialogVisible.value = true
}

const handleEdit = (row) => {
  Object.assign(form, row)
  dialogVisible.value = true
}

const saveData = async () => {
  try {
    await axios.post('http://localhost:8080/admin/dept/save', form)
    ElMessage.success('配置保存成功')
    dialogVisible.value = false
    fetchData()
  } catch (error) {
    ElMessage.error('保存失败')
  }
}

const handleDelete = (id) => {
  ElMessageBox.confirm('确定要删除该部门账号吗？', '警告', { type: 'warning' }).then(async () => {
    try {
      await axios.delete(`http://localhost:8080/admin/dept/delete/${id}`)
      ElMessage.success('删除成功')
      fetchData()
    } catch (error) {}
  }).catch(() => {})
}
</script>