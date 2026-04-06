<template>
  <div>
    <el-card>
      <template #header>
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <span style="font-weight: bold;">👪 家长账号管理</span>
          <el-button type="primary" @click="handleAdd">生成家长账号</el-button>
        </div>
      </template>

      <el-table :data="tableData" style="width: 100%" border stripe>
        <el-table-column prop="parentId" label="家长ID (用于绑定学生)" width="180">
          <template #default="scope">
            <el-tag type="danger" effect="dark">ID: {{ scope.row.parentId }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="name" label="家长姓名" />
        <el-table-column prop="relation" label="身份角色">
          <template #default="scope">
            <el-tag type="warning">{{ scope.row.relation || '家长' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="phone" label="手机号(登录账号)" />
        <el-table-column prop="password" label="登录密码" />

        <el-table-column label="操作" width="180">
          <template #default="scope">
            <el-button size="small" @click="handleEdit(scope.row)">编辑</el-button>
            <el-button size="small" type="danger" @click="handleDelete(scope.row.parentId)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="dialogVisible" :title="form.parentId ? '编辑家长信息' : '生成家长账号'" width="400px">
      <el-form :model="form" label-width="80px">
        <el-form-item label="家长姓名">
          <el-input v-model="form.name" placeholder="如：李四爸爸"></el-input>
        </el-form-item>
        <el-form-item label="身份角色">
          <el-radio-group v-model="form.relation">
            <el-radio label="爸爸">爸爸</el-radio>
            <el-radio label="妈妈">妈妈</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="手机号">
          <el-input v-model="form.phone" placeholder="将作为登录账号"></el-input>
        </el-form-item>
        <el-form-item label="初始密码">
          <el-input v-model="form.password" placeholder="如：123456"></el-input>
        </el-form-item>
      </el-form>

      <div style="padding: 10px 20px; color: #E6A23C; font-size: 13px; line-height: 1.5; background: #fdf6ec; border-radius: 4px; margin-bottom: 15px;">
        <strong>💡 绑定提示：</strong>生成家长账号后，请记住分配的【家长ID】，然后前往“学生档案管理”页面，将该ID填写到对应学生的记录中，即可完成账号绑定！
      </div>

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
const form = reactive({ parentId: null, name: '', phone: '', password: '', relation: '爸爸' })

const fetchList = async () => {
  try {
    const res = await axios.get('http://localhost:8080/admin/parent/list')
    tableData.value = res.data
  } catch (error) {
    console.error('获取列表失败', error)
  }
}

onMounted(() => {
  fetchList()
})

const handleAdd = () => {
  Object.assign(form, { parentId: null, name: '', phone: '', password: '' , relation: '爸爸'})
  dialogVisible.value = true
}

const handleEdit = (row) => {
  Object.assign(form, row)
  dialogVisible.value = true
}

const saveData = async () => {
  try {
    await axios.post('http://localhost:8080/admin/parent/save', form)
    ElMessage.success('保存成功')
    dialogVisible.value = false
    fetchList()
  } catch (error) {
    ElMessage.error('保存失败')
  }
}

const handleDelete = (id) => {
  ElMessageBox.confirm('确定要删除该家长账号吗？', '危险操作', { type: 'warning' }).then(async () => {
    try {
      await axios.delete(`http://localhost:8080/admin/parent/delete/${id}`)
      ElMessage.success('删除成功')
      fetchList()
    } catch (error) {
      ElMessage.error('删除失败')
    }
  }).catch(() => {})
}
</script>