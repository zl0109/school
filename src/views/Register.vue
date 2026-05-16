<template>
  <div class="register-wrapper">
    <div class="register-box">
      <div class="header">
        <h2>家长自助注册系统</h2>
        <p>注册成功即可自动绑定您的孩子</p>
      </div>

      <el-form ref="registerFormRef" :model="form" :rules="rules" label-width="90px" size="large">
        <el-divider content-position="left">学生身份验证 (必填)</el-divider>
        <el-form-item label="学生学号" prop="studentNo">
          <el-input v-model="form.studentNo" placeholder="请输入孩子的学号" clearable></el-input>
        </el-form-item>
        <el-form-item label="学生姓名" prop="studentName">
          <el-input v-model="form.studentName" placeholder="请输入孩子的真实姓名" clearable></el-input>
        </el-form-item>

        <el-divider content-position="left">家长账号设置</el-divider>
        <el-form-item label="您的姓名" prop="parentName">
          <el-input v-model="form.parentName" placeholder="请输入您的姓名" clearable></el-input>
        </el-form-item>
        <el-form-item label="亲属关系" prop="relation">
          <el-radio-group v-model="form.relation">
            <el-radio label="爸爸">爸爸</el-radio>
            <el-radio label="妈妈">妈妈</el-radio>
            <el-radio label="其他">其他</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="手机号码" prop="phone">
          <el-input v-model="form.phone" placeholder="将作为登录账号" clearable maxlength="11"></el-input>
        </el-form-item>
        <el-form-item label="设置密码" prop="password">
          <el-input v-model="form.password" type="password" placeholder="6-12位数字和英文组合" show-password></el-input>
        </el-form-item>

        <el-form-item>
          <el-button type="primary" @click="handleRegister" class="w-full" :loading="isSubmitting">
            立即注册并绑定
          </el-button>
        </el-form-item>

        <div class="footer-links">
          <span class="back-login" @click="router.push('/')">已有账号？返回登录 <el-icon><ArrowRight /></el-icon></span>
        </div>
      </el-form>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'
import { ElMessage } from 'element-plus'
import { ArrowRight } from '@element-plus/icons-vue'

const router = useRouter()
const registerFormRef = ref(null)
const isSubmitting = ref(false)

const form = reactive({
  studentNo: '',
  studentName: '',
  parentName: '',
  relation: '妈妈',
  phone: '',
  password: ''
})

// 自定义密码校验规则：必须同时包含数字和字母，长度6-12位
const validatePassword = (rule, value, callback) => {
  const regex = /^(?=.*[a-zA-Z])(?=.*\d)[a-zA-Z\d]{6,12}$/
  if (value === '') {
    callback(new Error('请输入密码'))
  } else if (!regex.test(value)) {
    callback(new Error('密码格式错误，必须为 6-12 位且包含数字和英文'))
  } else {
    callback()
  }
}

// Element Plus 表单校验规则
const rules = reactive({
  studentNo: [{ required: true, message: '请输入学生学号', trigger: 'blur' }],
  studentName: [{ required: true, message: '请输入学生姓名', trigger: 'blur' }],
  parentName: [{ required: true, message: '请输入您的真实姓名', trigger: 'blur' }],
  phone: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入合法的 11 位手机号码', trigger: 'blur' }
  ],
  password: [{ required: true, validator: validatePassword, trigger: 'blur' }]
})

const handleRegister = () => {
  if (!registerFormRef.value) return

  registerFormRef.value.validate(async (valid) => {
    if (valid) {
      isSubmitting.value = true
      try {
        const res = await axios.post('http://localhost:8080/auth/register', form)
        if (res.data.code === 200) {
          ElMessage.success('🎉 注册成功！已成功绑定学生档案。')
          // 延迟 1.5 秒跳转登录页
          setTimeout(() => { router.push('/') }, 1500)
        } else {
          // 根据后端的具体错误（如手机号重复、找不到学生）精准提示
          ElMessage.error(res.data.msg)
        }
      } catch (error) {
        ElMessage.error('服务器连接异常，请稍后再试')
      } finally {
        isSubmitting.value = false
      }
    } else {
      ElMessage.warning('请检查表单中填写是否有误')
    }
  })
}
</script>

<style scoped>
.register-wrapper {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #f0f2f5; /* 配合扁平化系统的浅灰背景 */
}

.register-box {
  width: 480px;
  background-color: #ffffff;
  padding: 40px;
  border-radius: 8px;
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.05);
}

.header { text-align: center; margin-bottom: 30px; }
.header h2 { margin: 0 0 10px; color: #303133; font-size: 24px; letter-spacing: 1px;}
.header p { margin: 0; color: #909399; font-size: 14px; }

.w-full { width: 100%; font-size: 16px; font-weight: bold; letter-spacing: 2px;}

.footer-links { text-align: center; margin-top: 15px; }
.back-login { font-size: 14px; color: #409EFF; cursor: pointer; display: inline-flex; align-items: center; transition: color 0.2s;}
.back-login:hover { color: #66b1ff; }
</style>