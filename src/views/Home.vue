<template>
  <div class="home-container">
    <div class="shortcut-container">
      <el-card class="shortcut-card" style="background-color: #409EFF;" @click="router.push('/layout/notice')">
        <div class="card-content">📝 通知与作业</div>
      </el-card>

      <el-card class="shortcut-card" style="background-color: #67C23A;" @click="router.push('/layout/score')">
        <div class="card-content">
          📊 {{ ['student', 'parent'].includes(currentUser.role) ? '成绩查看' : '成绩管理' }}
        </div>
      </el-card>

      <el-card v-if="currentUser.role !== 'student'" class="shortcut-card" style="background-color: #E6A23C;" @click="router.push('/layout/leave')">
        <div class="card-content">📅 请假审批</div>
      </el-card>

      <el-card class="shortcut-card" style="background-color: #F56C6C;" @click="router.push('/layout/message')">
        <div class="card-content">💬 消息互动</div>
      </el-card>
    </div>

    <el-row :gutter="20" style="margin-top: 20px;">
      <el-col :span="12">
        <el-card shadow="hover" class="box-card">
          <template #header>
            <div class="card-header">🏫 学校要闻</div>
          </template>
          <div class="news-list">
            <div class="news-item" v-for="i in 5" :key="i">
              <span class="news-title">▶ 关于召开2026年春季学期教研会议的通知</span>
              <span class="news-date">2026-03-16</span>
            </div>
          </div>
        </el-card>
      </el-col>

      <el-col :span="12">
        <el-card shadow="hover" class="box-card">
          <template #header>
            <div class="card-header">👤 个人信息</div>
          </template>
          <div class="info-content">
            <p><strong>当前登录：</strong>{{ currentUser.userName || '未知' }}</p>
            <p><strong>系统角色：</strong>{{ getRoleName(currentUser.role) }}</p>
            <p><strong>当前学年：</strong>2025-2026学年 春季学期</p>
            <p><strong>系统状态：</strong>运行良好</p>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'

const router = useRouter()
const currentUser = JSON.parse(localStorage.getItem('user') || '{}')

// 专门用来翻译角色英文为中文的魔法函数
const getRoleName = (role) => {
  const roleMap = {
    'admin': '系统管理员',
    'headmaster': '班主任',
    'teacher': '普通教师',
    'student': '学生',
    'parent': '家长'
  }
  return roleMap[role] || '未知'
}
</script>

<style scoped>
/* 🌟 核心魔法：使用 flex 布局，不管里面有几个方块，都会自动平分宽度并填满整行！ */
.shortcut-container {
  display: flex;
  gap: 20px; /* 方块之间的间距 */
}
.shortcut-card {
  flex: 1; /* 每个方块伸展同样的比例 */
  color: white;
  cursor: pointer;
  border: none;
  transition: all 0.3s;
}
.shortcut-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 8px 15px rgba(0,0,0,0.2);
}
.card-content {
  text-align: center;
  font-size: 20px;
  font-weight: bold;
  padding: 20px 0;
}
.card-header { font-weight: bold; font-size: 16px; }
.news-item { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px dashed #eee; color: #606266; cursor: pointer; }
.news-item:hover { color: #409EFF; }
.news-date { color: #999; font-size: 14px; }
.info-content p { line-height: 2; font-size: 15px; color: #606266; }
</style>