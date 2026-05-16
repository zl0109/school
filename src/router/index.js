import { createRouter, createWebHistory } from 'vue-router'
import Login from '../views/Login.vue'
import Layout from '../views/Layout.vue'
import Home from '../views/Home.vue'
import Score from '../views/Score.vue'
import Notice from '../views/Notice.vue'
import Leave from '../views/Leave.vue'
import Message from '../views/Message.vue'
import AdminHome from '../views/AdminHome.vue'
import TeacherManage from '../views/TeacherManage.vue'
import StudentManage from '../views/StudentManage.vue'
import ParentManage from '../views/ParentManage.vue'
import ClassManage from '../views/ClassManage.vue'
import DeptManage from '../views/DeptManage.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'login',
      component: Login
    },
    //独立的注册页面路由
    {
      path: '/register',
      name: 'register',
      component: () => import('../views/Register.vue')
    },
    {
      path: '/layout',
      name: 'layout',
      component: Layout,
      redirect: '/layout/home',
      children: [
        { path: 'home', name: 'home', component: Home },
        { path: 'score', name: 'score', component: Score },
        { path: 'notice', name: 'notice', component: Notice },
        { path: 'leave', name: 'leave', component: Leave },
        { path: 'message', name: 'message', component: Message },
        { path: 'admin-home', name: 'admin-home', component: AdminHome },
        { path: 'teacher-manage', name: 'teacher-manage', component: TeacherManage },
        { path: 'student-manage', name: 'student-manage', component: StudentManage },
        { path: 'parent-manage', name: 'parent-manage', component: ParentManage },
        { path: 'class-manage', name: 'class-manage', component: ClassManage },
        { path: 'dept-manage', name: 'dept-manage', component: DeptManage },
        { path: 'fee', name: 'FeeManage', component: () => import('../views/FeeManage.vue') }
      ]
    }
  ]
})

export default router