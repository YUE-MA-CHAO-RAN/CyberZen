<template>
  <view class="mz-nav">
    <view class="mz-nav-pill">
      <button class="mz-nav-item" @click="goHome">
        <view class="mz-nav-ic" :class="{ 'mz-nav-ic-active': active === 'home' }">
          <FlowIcon name="save" :size="18" :color="active === 'home' ? '#00dbe9' : '#e2e2e8'" />
        </view>
        <text class="mz-nav-txt" :class="{ 'mz-nav-txt-active': active === 'home' }">首页</text>
      </button>

      <button class="mz-nav-item" @click="goMe">
        <view class="mz-nav-ic" :class="{ 'mz-nav-ic-active': active === 'me' }">
          <FlowIcon name="auto_awesome" :size="18" :color="active === 'me' ? '#00dbe9' : '#e2e2e8'" />
        </view>
        <text class="mz-nav-txt" :class="{ 'mz-nav-txt-active': active === 'me' }">我的</text>
      </button>
    </view>
  </view>
</template>

<script setup>
import FlowIcon from '../../../index/components/FlowIcon.vue'

const props = defineProps({
  active: { type: String, default: 'home' }
})

const goHome = () => {
  if (props.active === 'home') return
  uni.reLaunch({ url: '/pages/mobile/home' })
}

const goMe = () => {
  if (props.active === 'me') return
  uni.reLaunch({ url: '/pages/mobile/me' })
}
</script>

<style scoped>
.mz-nav{
  position:fixed;
  left:0;
  right:0;
  bottom:0;
  z-index:30;
  display:flex;
  justify-content:center;
  padding:4px 10px calc(4px + env(safe-area-inset-bottom, 0px));
  background:rgba(226,226,232,.06);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
  border-top:1px solid rgba(255,255,255,.05);
}
.mz-nav-pill{
  width:100%;
  max-width:none;
  display:flex;
  align-items:center;
  justify-content:center;
  gap:0;
  padding:0;
  border-radius:0;
  border:0;
  background:transparent;
  box-shadow:none;
}
.mz-nav-item{
  display:flex;
  flex-direction:column;
  align-items:center;
  gap:2px;
  background:transparent;
  border:0;
  padding:2px 4px;
  flex:1;
}
.mz-nav-item::after{display:none}
.mz-nav-ic{
  width:32px;
  height:32px;
  border-radius:9999px;
  display:flex;
  align-items:center;
  justify-content:center;
  opacity:.55;
  transition:transform 180ms ease, opacity 260ms ease;
}
.mz-nav-ic-active{
  background:rgba(0,219,233,.08);
  opacity:1;
}
.mz-nav-item:active .mz-nav-ic{
  transform:scale(.98);
}
.mz-nav-txt{
  font-size:9px;
  letter-spacing:.06em;
  opacity:.72;
  color:#b9cacb;
  font-weight:500;
}
.mz-nav-txt-active{
  color:#00f0ff;
  opacity:1;
}
</style>
