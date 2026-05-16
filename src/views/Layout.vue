<template>
  <el-container class="layout-container">
    <el-header class="header">
      <div class="header-left" @click="goHome" title="回到首页">
        <span class="logo-text">家校通互动系统</span>
        <span class="welcome-text"> | 欢迎您，{{ currentUser.userName }} ({{ roleName }})</span>
      </div>

      <div class="header-right">
        <el-button
            v-if="currentUser.role !== 'admin' && route.path !== '/layout/home'"
            type="primary"
            size="small"
            @click="goHome"
            style="margin-right: 15px; background-color: rgba(255,255,255,0.2); border: none;"
        >
          返回首页
        </el-button>

        <el-button type="warning" size="small" @click="pwdDialogVisible = true" style="margin-right: 15px;">
          修改密码
        </el-button>

        <el-button type="danger" size="small" @click="handleLogout">退出登录</el-button>
      </div>
    </el-header>

    <el-menu
        v-if="currentUser.role === 'admin'"
        :default-active="route.path"
        mode="horizontal"
        router
        class="admin-top-menu"
    >
      <el-menu-item index="/layout/admin-home">首页</el-menu-item>
      <el-menu-item
          index="/layout/dept-manage"
          v-if="currentUser.deptType === 'center' || (currentUser.deptType === 'academic' && (currentUser.position === '主任' || currentUser.position === '副主任'))"
      >
        部门管理
      </el-menu-item>
      <el-menu-item index="/layout/class-manage">班级管理</el-menu-item>
      <el-menu-item index="/layout/teacher-manage">教师管理</el-menu-item>
      <el-menu-item index="/layout/student-manage">学生管理</el-menu-item>
      <el-menu-item index="/layout/parent-manage">家长管理</el-menu-item>
      <el-menu-item index="/layout/notice">通知管理</el-menu-item>
      <el-menu-item index="/layout/fee">缴费管理</el-menu-item>
    </el-menu>

    <el-main class="main" :class="{'admin-main': currentUser.role === 'admin'}">
      <router-view></router-view>
    </el-main>

    <el-dialog v-model="pwdDialogVisible" title="修改登录密码" width="400px">
      <el-form :model="pwdForm" label-width="90px">
        <el-form-item label="原密码">
          <el-input v-model="pwdForm.oldPassword" type="password" show-password></el-input>
        </el-form-item>
        <el-form-item label="新密码">
          <el-input v-model="pwdForm.newPassword" type="password" show-password></el-input>
        </el-form-item>
        <el-form-item label="确认新密码">
          <el-input v-model="pwdForm.confirmPassword" type="password" show-password></el-input>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="pwdDialogVisible = false">取 消</el-button>
        <el-button type="primary" @click="submitPwdChange">确认修改</el-button>
      </template>
    </el-dialog>
  </el-container>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import axios from 'axios'

const router = useRouter()
const route = useRoute()

const currentUser = ref({})
const roleName = ref('')

const pwdDialogVisible = ref(false)
const pwdForm = reactive({ oldPassword: '', newPassword: '', confirmPassword: '' })

onMounted(() => {
  const userStr = localStorage.getItem('user')
  if (userStr) {
    currentUser.value = JSON.parse(userStr)
    const role = currentUser.value.role
    if (role === 'admin') {
      // 获取部门名称
      const deptName = currentUser.value.deptType === 'academic' ? '教务处' : '管理中心'
      // 获取具体职务（如果没拿到默认空白）
      const pos = currentUser.value.position
      roleName.value = pos ? `${deptName} - ${pos}` : deptName
    } else if (role === 'headmaster') {
      roleName.value = '班主任'
    } else if (role === 'teacher') {
      roleName.value = '普通教师'
    } else if (role === 'student') {
      roleName.value = '学生'
    } else {
      roleName.value = '家长'
    }
  } else {
    router.push('/')
  }
})

const submitPwdChange = async () => {
  if (!pwdForm.oldPassword || !pwdForm.newPassword || !pwdForm.confirmPassword) {
    ElMessage.warning('请填写完整！')
    return
  }
  if (pwdForm.newPassword !== pwdForm.confirmPassword) {
    ElMessage.warning('两次密码不一致！')
    return
  }
  try {
    const res = await axios.post('http://localhost:8080/auth/updatePassword', {
      userId: currentUser.value.userId,
      role: currentUser.value.role,
      oldPassword: pwdForm.oldPassword,
      newPassword: pwdForm.newPassword
    })
    if (res.data.code === 200) {
      ElMessage.success(res.data.msg)
      pwdDialogVisible.value = false
      setTimeout(() => handleLogout(), 1500)
    } else {
      ElMessage.error(res.data.msg)
    }
  } catch (error) {
    ElMessage.error('密码修改失败！')
  }
}

const goHome = () => {
  if (currentUser.value.role === 'admin') {
    router.push('/layout/admin-home')
  } else {
    router.push('/layout/home')
  }
}

const handleLogout = () => {
  localStorage.removeItem('user')
  router.push('/')
}
</script>

<style scoped>
.layout-container { height: 100vh; }

/*  指定的蓝 #0483D5 */
.header {
  background-color: #0483D5;
  color: white;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 20px;
  box-shadow: 0 2px 8px rgba(4, 131, 213, 0.4);
  z-index: 10;
}
.header-left { cursor: pointer; }

.logo-text { font-size: 22px; font-weight: bold; color: #ffffff; letter-spacing: 1px; }
.welcome-text { font-size: 15px; margin-left: 10px; color: #e6f7ff; }

/* 部门横向导航栏样式 */
.admin-top-menu {
  display: flex;
  justify-content: center; /* 菜单居中显示 */
  border-bottom: 1px solid #dcdfe6;
  background-color: #ffffff;
  box-shadow: 0 2px 4px rgba(0,0,0,0.05);
  z-index: 9;
}
.admin-top-menu .el-menu-item {
  font-size: 16px;
  font-weight: bold;
  padding: 0 30px;
}
.admin-top-menu .el-menu-item.is-active {
  color: #0483D5 !important;
  border-bottom: 3px solid #0483D5 !important;
}

/* 根据角色调整主体部分的背景和内边距，显得更饱满 */
.main { background-color: #f0f2f5; padding: 20px; }
.admin-main { padding: 30px 40px; } /* 部门页面的两边留白多一点，更有企业范 */
</style>