<template>
  <div class="login-wrapper">
    <div class="bg-shape shape-blue"></div>
    <div class="bg-shape shape-purple"></div>
    <div class="bg-shape shape-cyan"></div>
    <div class="bg-grid-pattern"></div>

    <div class="content-container">

      <div class="visual-panel">
        <div class="brand-header">
          <div class="brand-logo">
            <svg viewBox="0 0 24 24" width="32" height="32" stroke="currentColor" stroke-width="2" fill="none">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"></path>
            </svg>
          </div>
          <span class="brand-name">家校通家校互动系统</span>
        </div>
        <h1 class="visual-title">构建智慧校园新生态</h1>
        <p class="visual-desc">基于数据驱动的现代化教育连接枢纽，打破信息孤岛，让家校沟通更高效、更纯粹。</p>
      </div>

      <div class="login-panel">
        <div class="login-card">
          <div class="form-header">
            <h2 class="form-title">系统登录</h2>
            <p class="form-subtitle">欢迎回来，请选择您的身份并登录系统</p>
          </div>

          <div class="input-group">
            <span class="input-icon">
              <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                <circle cx="12" cy="7" r="4"></circle>
              </svg>
            </span>
            <input type="text" v-model="loginForm.username" placeholder="请输入用户名" class="form-input" />
          </div>

          <div class="input-group">
            <span class="input-icon">
              <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
              </svg>
            </span>
            <input :type="showPassword ? 'text' : 'password'" v-model="loginForm.password" placeholder="请输入密码" class="form-input" />

            <span class="password-toggle" @click="showPassword = !showPassword">
              <svg v-if="!showPassword" viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                <circle cx="12" cy="12" r="3"></circle>
              </svg>
              <svg v-else viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none">
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                <line x1="1" y1="1" x2="23" y2="23"></line>
              </svg>
            </span>
          </div>

          <div class="role-selector">
            <div class="role-option" :class="{ 'active': loginForm.role === 'admin' }" @click="loginForm.role = 'admin'">部门</div>
            <div class="role-option" :class="{ 'active': loginForm.role === 'teacher' }" @click="loginForm.role = 'teacher'">教师</div>
            <div class="role-option" :class="{ 'active': loginForm.role === 'parent' }" @click="loginForm.role = 'parent'">家长</div>
            <div class="role-option" :class="{ 'active': loginForm.role === 'student' }" @click="loginForm.role = 'student'">学生</div>
          </div>

          <button class="submit-btn" @click="handleLogin">登录进入</button>

          <div class="extra-options">
            <span v-if="loginForm.role === 'parent'" class="register-link" @click="router.push('/register')">
              家长点击此处进行注册
              <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" style="margin-left: 2px;">
                <polyline points="9 18 15 12 9 6"></polyline>
              </svg>
            </span>
          </div>

        </div>
      </div>

    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'
import { ElMessage } from 'element-plus'

const router = useRouter()
const showPassword = ref(false)

const loginForm = reactive({
  username: '',
  password: '',
  role: 'parent' // 默认选中家长，这样一打开页面就能看到注册入口
})

const handleLogin = async () => {
  if (!loginForm.username || !loginForm.password) {
    ElMessage.warning('请输入完整登录信息')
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
    ElMessage.error('系统服务连接异常')
  }
}
</script>

<style scoped>
.login-wrapper {
  width: 100vw;
  height: 100vh;
  position: relative;
  overflow: hidden;
  background-color: #eef2f6;
  display: flex;
  align-items: center;
  justify-content: center;
}

.bg-shape {
  position: absolute;
  border-radius: 50%;
  filter: blur(80px);
  opacity: 0.8;
  z-index: 0;
}

.shape-blue {
  width: 600px;
  height: 600px;
  background-color: #dbeafe;
  top: -150px;
  right: -100px;
}

.shape-purple {
  width: 500px;
  height: 500px;
  background-color: #e0e7ff;
  bottom: -100px;
  left: -150px;
}

.shape-cyan {
  width: 400px;
  height: 400px;
  background-color: #ccfbf1;
  top: 40%;
  left: 30%;
  opacity: 0.6;
}

.bg-grid-pattern {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-image: radial-gradient(#9ca3af 1px, transparent 1px);
  background-size: 32px 32px;
  opacity: 0.15;
  z-index: 1;
}

.content-container {
  width: 100%;
  max-width: 1200px;
  height: 100%;
  display: flex;
  position: relative;
  z-index: 10;
}

.visual-panel {
  flex: 1.2;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 0 5%;
}

.brand-header {
  display: flex;
  align-items: center;
  margin-bottom: 40px;
}

.brand-logo {
  width: 48px;
  height: 48px;
  background-color: #3b82f6;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #ffffff;
  margin-right: 16px;
  box-shadow: 0 8px 16px rgba(59, 130, 246, 0.3);
}

.brand-name {
  font-size: 24px;
  font-weight: 800;
  color: #1e293b;
  letter-spacing: 1px;
}

.visual-title {
  font-size: 42px;
  font-weight: 800;
  color: #0f172a;
  margin-bottom: 24px;
  line-height: 1.2;
}

.visual-desc {
  font-size: 16px;
  color: #64748b;
  line-height: 1.8;
  max-width: 480px;
}

.login-panel {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding-right: 5%;
}

.login-card {
  width: 100%;
  max-width: 420px;
  background-color: #ffffff;
  padding: 50px 40px;
  border-radius: 20px;
  box-shadow: 0 20px 50px -12px rgba(0, 0, 0, 0.15), 0 0 0 1px rgba(0,0,0,0.02);
  box-sizing: border-box;
}

.form-header {
  margin-bottom: 35px;
}

.form-title {
  font-size: 24px;
  font-weight: 700;
  color: #1e293b;
  margin-bottom: 8px;
}

.form-subtitle {
  font-size: 14px;
  color: #94a3b8;
}

.input-group {
  position: relative;
  margin-bottom: 24px;
  width: 100%;
  box-sizing: border-box;
}

.input-icon {
  position: absolute;
  left: 16px;
  top: 50%;
  transform: translateY(-50%);
  color: #cbd5e1;
  display: flex;
  transition: color 0.3s;
}

.form-input {
  width: 100%;
  height: 50px;
  padding: 0 16px 0 46px;
  background-color: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  font-size: 14px;
  color: #334155;
  box-sizing: border-box;
  transition: all 0.3s;
}

.form-input::placeholder {
  color: #94a3b8;
}

.form-input:focus {
  background-color: #ffffff;
  border-color: #3b82f6;
  box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.1);
  outline: none;
}

.input-group:focus-within .input-icon {
  color: #3b82f6;
}

.password-toggle {
  position: absolute;
  right: 16px;
  top: 50%;
  transform: translateY(-50%);
  color: #cbd5e1;
  cursor: pointer;
  display: flex;
  transition: color 0.2s;
}

.password-toggle:hover {
  color: #3b82f6;
}

.role-selector {
  display: flex;
  background-color: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 4px;
  margin-bottom: 32px;
  width: 100%;
  box-sizing: border-box;
}

.role-option {
  flex: 1;
  text-align: center;
  font-size: 13px;
  color: #64748b;
  padding: 12px 0;
  cursor: pointer;
  border-radius: 6px;
  transition: all 0.2s;
}

.role-option.active {
  background-color: #ffffff;
  color: #3b82f6;
  font-weight: 600;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
}

.submit-btn {
  width: 100%;
  height: 50px;
  background-color: #3b82f6;
  color: #ffffff;
  border: none;
  border-radius: 10px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  box-sizing: border-box;
  transition: background-color 0.2s, transform 0.1s;
}

.submit-btn:hover {
  background-color: #2563eb;
}

.submit-btn:active {
  transform: translateY(1px);
}

/*注册链接*/
.extra-options {
  margin-top: 20px;
  text-align: center;
  min-height: 20px; /* 设定最小高度，防止切换身份时因为DOM显隐导致整个登录框高度跳动 */
}

.register-link {
  font-size: 13px;
  color: #64748b;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s;
}

.register-link:hover {
  color: #3b82f6;
  text-decoration: underline;
  text-underline-offset: 4px;
}
</style>