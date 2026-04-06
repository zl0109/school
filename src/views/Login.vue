<template>
  <div class="login-container">
    <div class="login-form">
      <div class="title-container">
        <span class="main-title">家校通</span>
        <span class="sub-title">互动系统</span>
      </div>

      <div class="input-item icon-input-wrapper">
        <span class="input-icon">
          <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
            <circle cx="12" cy="7" r="4"></circle>
          </svg>
        </span>
        <input type="text" v-model="loginForm.username" placeholder="用户名" class="custom-input with-icon" />
      </div>

      <div class="input-item icon-input-wrapper">
        <span class="input-icon">
          <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
          </svg>
        </span>
        <input :type="showPassword ? 'text' : 'password'" v-model="loginForm.password" placeholder="密码" class="custom-input with-icon password-input" />

        <span class="password-eye" @click="showPassword = !showPassword">
          <svg v-if="!showPassword" viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
            <circle cx="12" cy="12" r="3"></circle>
          </svg>
          <svg v-else viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
            <line x1="1" y1="1" x2="23" y2="23"></line>
          </svg>
        </span>
      </div>

      <div class="role-group">
        <span class="role-label">角色</span>
        <label><input type="radio" v-model="loginForm.role" value="admin"> 部门</label>
        <label><input type="radio" v-model="loginForm.role" value="teacher"> 教师</label>
        <label><input type="radio" v-model="loginForm.role" value="parent"> 家长</label>
        <label><input type="radio" v-model="loginForm.role" value="student"> 学生</label>
      </div>

      <button class="login-btn" @click="handleLogin">登 录</button>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'
import { ElMessage } from 'element-plus'

const router = useRouter()

// 控制密码显示/隐藏的开关变量
const showPassword = ref(false)

const loginForm = reactive({
  username: '',
  password: '',
  role: 'parent'
})

const handleLogin = async () => {
  // 防止提交空表单
  if (!loginForm.username || !loginForm.password) {
    ElMessage.warning('请输入账号和密码！')
    return
  }

  try {
    const response = await axios.post('http://localhost:8080/auth/login', loginForm)

    if (response.data.code === 200) {
      ElMessage.success(response.data.msg)
      const userData = response.data
      userData.loginPortal = loginForm.role
      localStorage.setItem('user', JSON.stringify(userData))

      if (response.data.role === 'admin') {
        router.push('/layout/admin-home')
      } else {
        router.push('/layout/home')
      }
    } else {
      ElMessage.error(response.data.msg)
    }
  } catch (error) {
    ElMessage.error('服务器连接失败，请检查后端是否启动！')
  }
}
</script>

<style scoped>
.login-container {
  width: 100vw;
  height: 100vh;
  background-image: url('../assets/picture/login.jpg');
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  padding-left: 12vw;
  box-sizing: border-box;
  overflow: hidden;
}

.login-form {
  width: 380px;
  background: transparent;
  padding: 40px;
}

.title-container {
  display: flex;
  justify-content: center;
  align-items: baseline;
  margin-bottom: 40px;
}

.main-title {
  font-size: 36px;
  color: #4a8cff;
  font-weight: bold;
  letter-spacing: 2px;
}

.sub-title {
  font-size: 22px;
  color: #6a8eed;
  font-weight: normal;
  margin-left: 10px;
  letter-spacing: 1px;
}

.input-item {
  margin-bottom: 25px;
}

.custom-input {
  width: 100%;
  height: 45px;
  padding: 0 15px;
  border: 1px solid #dcdfe6;
  border-radius: 25px;
  outline: none;
  font-size: 14px;
  box-sizing: border-box;
  transition: border-color 0.2s;
}

.custom-input:focus {
  border-color: #409eff;
}

.role-group {
  display: flex;
  align-items: center;
  margin-bottom: 30px;
  font-size: 14px;
  color: #606266;
}

.role-label {
  margin-right: 15px;
  font-weight: bold;
}

.role-group label {
  margin-right: 12px;
  cursor: pointer;
  display: flex;
  align-items: center;
}

.role-group input[type="radio"] {
  margin-right: 4px;
}

.login-btn {
  width: 100%;
  height: 45px;
  background-color: #4a8cff;
  color: white;
  border: none;
  border-radius: 25px;
  font-size: 18px;
  letter-spacing: 5px;
  cursor: pointer;
  box-shadow: 0 4px 10px rgba(74, 140, 255, 0.3);
  transition: background-color 0.3s, transform 0.1s;
}

.login-btn:hover {
  background-color: #3a75db;
}

.login-btn:active {
  transform: scale(0.98);
}

.icon-input-wrapper {
  position: relative;
  display: flex;
  align-items: center;
}

.input-icon {
  position: absolute;
  left: 15px;
  color: #909399;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10;
}

.custom-input.with-icon {
  padding-left: 45px;
}

.icon-input-wrapper:focus-within .input-icon {
  color: #409eff;
  transition: color 0.3s ease;
}

/* 🌟 新增：小眼睛图标的样式和位置 */
.password-eye {
  position: absolute;
  right: 15px; /* 固定在输入框右侧 */
  color: #c0c4cc;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10;
  transition: color 0.2s;
}

.password-eye:hover {
  color: #409eff; /* 鼠标悬浮时变蓝 */
}

/* 带小眼睛的密码框，右侧也要留出内边距防止文字挡住图标 */
.custom-input.password-input {
  padding-right: 45px;
}
</style>