<template>
  <div class="dashboard-container">
    <div class="welcome-banner">
      <h2>部门管理控制台</h2>
      <p>今日系统运行平稳，全校各模块数据如下：</p>
    </div>

    <el-row :gutter="20" class="stat-row">
      <el-col :span="6">
        <el-card shadow="hover" class="data-card bg-class">
          <div class="data-icon"></div>
          <div class="data-content">
            <div class="data-title">班级总数</div>
            <div class="data-number">{{ stats.classCount }} <span class="unit">个</span></div>
          </div>
        </el-card>
      </el-col>

      <el-col :span="6">
        <el-card shadow="hover" class="data-card bg-teacher">
          <div class="data-icon"></div>
          <div class="data-content">
            <div class="data-title">在职教师总数</div>
            <div class="data-number">{{ stats.teacherCount }} <span class="unit">人</span></div>
          </div>
        </el-card>
      </el-col>

      <el-col :span="6">
        <el-card shadow="hover" class="data-card bg-student">
          <div class="data-icon"></div>
          <div class="data-content">
            <div class="data-title">在读学生总数</div>
            <div class="data-number">{{ stats.studentCount }} <span class="unit">人</span></div>
          </div>
        </el-card>
      </el-col>

      <el-col :span="6">
        <el-card shadow="hover" class="data-card bg-parent">
          <div class="data-icon"> </div>
          <div class="data-content">
            <div class="data-title">已绑定家长数</div>
            <div class="data-number">{{ stats.parentCount }} <span class="unit">人</span></div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" style="margin-top: 25px;">
      <el-col :span="14">
        <el-card class="box-card" shadow="never">
          <template #header>
            <div class="card-header">
              <span>⚙️ 系统运行环境</span>
            </div>
          </template>
          <el-descriptions column="2" border size="large">
            <el-descriptions-item label="系统版本">v2.1.0 </el-descriptions-item>
            <el-descriptions-item label="核心框架">Vue3 + Spring Boot 3</el-descriptions-item>
            <el-descriptions-item label="数据库引擎">MySQL 8.0</el-descriptions-item>
            <el-descriptions-item label="通讯协议">WebSocket</el-descriptions-item>
            <el-descriptions-item label="服务器架构">前后端分离设计</el-descriptions-item>
            <el-descriptions-item label="安全状态"><el-tag type="success">运行良好</el-tag></el-descriptions-item>
          </el-descriptions>
        </el-card>
      </el-col>

      <el-col :span="10">
        <el-card class="box-card" shadow="never">
          <template #header>
            <div class="card-header">
              <span>📌 待办事项</span>
            </div>
          </template>
          <div style="height: 180px; display: flex; align-items: center; justify-content: center;">
            <el-empty description="当前暂无待处理的审核任务" :image-size="80"></el-empty>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import axios from 'axios'

const stats = ref({
  classCount: 0,
  teacherCount: 0,
  studentCount: 0,
  parentCount: 0
})

const fetchStats = async () => {
  try {
    const res = await axios.get('http://localhost:8080/admin/dashboard/stats')
    stats.value = res.data
  } catch (error) {
    console.error('获取统计数据失败', error)
  }
}

onMounted(() => {
  fetchStats()
})
</script>

<style scoped>
.dashboard-container {
  max-width: 1400px;
  margin: 0 auto;
}

.welcome-banner {
  background-color: #ffffff;
  padding: 25px 30px;
  border-radius: 8px;
  border-left: 6px solid #0483D5;
  box-shadow: 0 2px 10px rgba(0,0,0,0.05);
  margin-bottom: 25px;
}
.welcome-banner h2 { margin: 0 0 10px 0; color: #303133; font-size: 22px; }
.welcome-banner p { margin: 0; color: #606266; font-size: 15px; }

.stat-row {
  margin-bottom: 25px;
}

.data-card {
  display: flex;
  align-items: center;
  border: none;
  border-radius: 8px;
  color: white;
}
/* 卡片背景色彩，让界面显得丰富饱满 */
.bg-class { background: linear-gradient(135deg, #3A8BFF 0%, #0483D5 100%); }
.bg-teacher { background: linear-gradient(135deg, #FF9A44 0%, #FC6076 100%); }
.bg-student { background: linear-gradient(135deg, #43E97B 0%, #38F9D7 100%); color: #333; }
.bg-parent { background: linear-gradient(135deg, #B224EF 0%, #7579FF 100%); }

.data-card :deep(.el-card__body) {
  display: flex;
  align-items: center;
  padding: 25px 20px;
  width: 100%;
}

.data-icon {
  font-size: 45px;
  margin-right: 20px;
  filter: drop-shadow(2px 4px 6px rgba(0,0,0,0.2));
}

.data-content {
  flex: 1;
}

.data-title {
  font-size: 14px;
  opacity: 0.9;
  margin-bottom: 5px;
}
.bg-student .data-title { color: #555; }

.data-number {
  font-size: 32px;
  font-weight: bold;
  letter-spacing: 1px;
}

.unit {
  font-size: 14px;
  font-weight: normal;
  opacity: 0.8;
}

.card-header {
  font-weight: bold;
  font-size: 16px;
  color: #303133;
}
</style>