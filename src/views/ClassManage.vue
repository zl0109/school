<template>
  <div>
    <el-card>
      <template #header>
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <span style="font-weight: bold;">🏫 班级架构管理</span>
          <el-button type="primary" @click="handleAdd">创建新班级</el-button>
        </div>
      </template>

      <el-table :data="tableData" style="width: 100%" border stripe>
        <el-table-column type="index" label="序号" width="80" />
        <el-table-column prop="className" label="班级名称" width="150"/>

        <el-table-column label="班主任" width="150">
          <template #default="scope">
            <el-tag :type="scope.row.headmasterId ? 'success' : 'info'">
              {{ getTeacherName(scope.row.headmasterId) }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="任课教师">
          <template #default="scope">
            <span style="color: #606266;">
              {{ getRegularTeacherNames(scope.row.teacherIds) }}
            </span>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="180">
          <template #default="scope">
            <el-button size="small" @click="handleEdit(scope.row)">分配师资</el-button>
            <el-button size="small" type="danger" @click="handleDelete(scope.row.classId)">解散</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="dialogVisible" :title="form.classId ? '班级师资配置' : '创建新班级'" width="450px">
      <el-form :model="form" label-width="90px">
        <el-form-item label="班级名称">
          <el-input v-model="form.className" placeholder="如：2026级3班"></el-input>
        </el-form-item>

        <el-form-item label="分配班主任">
          <el-select v-model="form.headmasterId" placeholder="请选择带班老师" clearable style="width: 100%;">
            <el-option
                v-for="teacher in availableHeadmasters"
                :key="teacher.teacherId"
                :label="teacher.name + ' (' + teacher.phone + ')'"
                :value="teacher.teacherId"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="任课教师">
          <el-select
              v-model="form.teacherIdsArray"
              multiple
              collapse-tags
              collapse-tags-tooltip
              placeholder="请按科目选择任课老师"
              style="width: 100%;"
          >
            <el-option-group
                v-for="group in groupedTeachers"
                :key="group.label"
                :label="group.label + '老师组'"
            >
              <el-option
                  v-for="teacher in group.options"
                  :key="teacher.teacherId"
                  :label="teacher.name"
                  :value="teacher.teacherId"
              />
            </el-option-group>
          </el-select>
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
import { ref, reactive, onMounted, computed } from 'vue'
import axios from 'axios'
import { ElMessage, ElMessageBox } from 'element-plus'

const tableData = ref([])
const teacherList = ref([])
const dialogVisible = ref(false)
const form = reactive({ classId: null, className: '', headmasterId: null, teacherIdsArray: [] })

const fetchData = async () => {
  try {
    const classRes = await axios.get('http://localhost:8080/admin/class/list')
    tableData.value = classRes.data

    const teacherRes = await axios.get('http://localhost:8080/admin/teacher/list')
    teacherList.value = teacherRes.data
  } catch (error) {
    console.error('获取数据失败', error)
  }
}

onMounted(() => { fetchData() })

const groupedTeachers = computed(() => {
  const regularTeachers = teacherList.value.filter(t => t.role === 'teacher')
  const groups = {}

  regularTeachers.forEach(t => {
    const subj = t.subject || '未分配科目'
    if (!groups[subj]) groups[subj] = []
    groups[subj].push(t)
  })

  return Object.keys(groups).map(subj => ({
    label: subj,
    options: groups[subj]
  }))
})

//计算当前“可用”的班主任列表
const availableHeadmasters = computed(() => {
  // 1. 收集全校所有已经被分配出去的班主任 ID
  const assignedIds = tableData.value
      .map(c => c.headmasterId)
      .filter(id => id != null) // 过滤掉还没分配的空值

  // 2. 从全体教师中过滤出真正的可用人员
  return teacherList.value.filter(t => {
    // 前提：必须拥有班主任角色
    if (t.role !== 'headmaster') return false

    //护航机制：如果是当前正在编辑的这个班级自己原有的班主任，必须保留显示
    if (form.headmasterId === t.teacherId) return true

    // 常规拦截：如果已经被别的班挑走了，就不显示
    return !assignedIds.includes(t.teacherId)
  })
})

const getTeacherName = (id) => {
  if (!id) return '暂未分配'
  const teacher = teacherList.value.find(t => t.teacherId === id)
  return teacher ? teacher.name : '未知教师'
}

// 🌟 这里加了极强的防白屏保护！强制转换为 String 再 split
const getRegularTeacherNames = (idsStr) => {
  if (!idsStr) return '暂未分配'
  const safeStr = String(idsStr) // 哪怕数据库传来的是整数 1，也能转成 "1"
  const idArray = safeStr.split(',').map(Number)
  const names = idArray.map(id => {
    const teacher = teacherList.value.find(t => t.teacherId === id)
    return teacher ? `${teacher.name}(${teacher.subject || '无'})` : '未知'
  })
  return names.join('、')
}

const handleAdd = () => {
  Object.assign(form, { classId: null, className: '', headmasterId: null, teacherIdsArray: [] })
  dialogVisible.value = true
}

const handleEdit = (row) => {
  const array = row.teacherIds ? String(row.teacherIds).split(',').map(Number) : []
  Object.assign(form, { ...row, teacherIdsArray: array })
  dialogVisible.value = true
}

const saveData = async () => {
  try {
    const dataToSubmit = {
      classId: form.classId,
      className: form.className,
      headmasterId: form.headmasterId,
      teacherIds: form.teacherIdsArray.join(',')
    }

    await axios.post('http://localhost:8080/admin/class/save', dataToSubmit)
    ElMessage.success('配置保存成功')
    dialogVisible.value = false
    fetchData()
  } catch (error) {
    ElMessage.error('保存失败')
  }
}

const handleDelete = (id) => {
  ElMessageBox.confirm('确定要解散该班级吗？', '警告', { type: 'warning' }).then(async () => {
    try {
      await axios.delete(`http://localhost:8080/admin/class/delete/${id}`)
      ElMessage.success('解散成功')
      fetchData()
    } catch (error) {}
  }).catch(() => {})
}
</script>