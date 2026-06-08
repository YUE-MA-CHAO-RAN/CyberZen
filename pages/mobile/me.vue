<template>
  <view class="mz-root">
    <MzBackground />

    <scroll-view class="mz-main" scroll-y :show-scrollbar="false">
      <view class="mz-main-inner">
        <MzProfileHeader />
        <MzStatsRow />
        <MzMenuList />
        <MzEnvSwitcher />

        <button class="mz-logout" @click="onLogout">退出登录</button>

        <view class="mz-bottom-space"></view>
      </view>
    </scroll-view>

    <view class="mz-decor"></view>
    <MzBottomNav active="me" />
  </view>
</template>

<script setup>
import { onMounted } from 'vue'
import MzBackground from './components/shared/MzBackground.vue'
import MzBottomNav from './components/shared/MzBottomNav.vue'
import MzProfileHeader from './components/me/MzProfileHeader.vue'
import MzStatsRow from './components/me/MzStatsRow.vue'
import MzMenuList from './components/me/MzMenuList.vue'
import MzEnvSwitcher from './components/me/MzEnvSwitcher.vue'

const onLogout = () => {
  uni.showModal({
    title: '退出登录',
    content: '确认退出登录吗？',
    confirmText: '退出',
    cancelText: '取消',
    success: (res) => {
      if (!res?.confirm) return
      const keys = ['token', 'access_token', 'refresh_token', 'user', 'profile', 'auth.token', 'cyberzen.auth.token']
      for (const k of keys) {
        try { uni.removeStorageSync(k) } catch (_) {}
      }
      uni.showToast({ title: '已退出登录', icon: 'none', duration: 1400 })
      setTimeout(() => {
        try { uni.reLaunch({ url: '/pages/mobile/home' }) } catch (_) {}
      }, 300)
    }
  })
}

onMounted(() => {
  try {
    const sys = uni.getSystemInfoSync()
    const w = Number(sys.windowWidth) || 0
    if (w > 820) uni.reLaunch({ url: '/pages/web/index' })
  } catch (_) {}
})
</script>

<style scoped>
.mz-root{
  width:100%;
  height:100vh;
  background:#111318;
  color:#e2e2e8;
  overflow:hidden;
}
.mz-main{
  position:relative;
  z-index:10;
  height:100vh;
}
.mz-main-inner{
  padding:calc(env(safe-area-inset-top, 0px) + 72px) 20px 0;
  max-width:420px;
  margin:0 auto;
}

.mz-logout{
  width:100%;
  margin-top:28px;
  padding:12px 14px;
  border-radius:14px;
  border:1px solid rgba(255,255,255,.06);
  background:rgba(255,255,255,.02);
  color:#e2e2e8;
  font-size:13px;
  letter-spacing:.12em;
  font-weight:500;
  opacity:.55;
}
.mz-logout::after{display:none}
.mz-logout:active{
  opacity:1;
  background:rgba(255,255,255,.05);
  transform:scale(.995);
}

.mz-decor{
  position:fixed;
  top:34vh;
  left:50%;
  transform:translateX(-50%);
  width:100%;
  max-width:420px;
  height:380px;
  background:rgba(0,219,233,.05);
  filter: blur(140px);
  border-radius:9999px;
  z-index:1;
  pointer-events:none;
}

.mz-bottom-space{
  height:92px;
}
</style>
