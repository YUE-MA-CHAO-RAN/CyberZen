<template>
  <view class="header" :style="{ paddingTop: headerPadTop }">
    <button class="btn" @click="$emit('back')">
      <text class="chev">‹</text>
    </button>
    <view class="pill">
      <text class="title">{{ title }}</text>
    </view>
    <button class="btn" @click="$emit('add')">
      <text class="plus">＋</text>
    </button>
  </view>
</template>

<script setup>
import { computed } from 'vue'

defineProps({ title: { type: String, default: '' } })
defineEmits(['back', 'add'])

const headerPadTop = computed(() => {
  try {
    const info = uni.getSystemInfoSync ? uni.getSystemInfoSync() : null
    const safeTop = info && info.safeAreaInsets && Number(info.safeAreaInsets.top) ? Number(info.safeAreaInsets.top) : 0
    const statusTop = info && Number(info.statusBarHeight) ? Number(info.statusBarHeight) : 0
    const top = Math.max(safeTop, statusTop)
    return `${top + 18}px`
  } catch (_) {
    return '18px'
  }
})
</script>

<style scoped>
.header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0 10px;}
.btn{width:42px;height:42px;border-radius:9999px;border:1px solid rgba(255,255,255,.10);background:rgba(255,255,255,.03);display:flex;align-items:center;justify-content:center;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);}
.btn::after{display:none}
.chev{font-size:26px;line-height:1;color:rgba(226,226,232,.92);margin-top:-2px;}
.plus{font-size:22px;line-height:1;color:rgba(226,226,232,.92);margin-top:-2px;}
.pill{flex:1;display:flex;align-items:center;justify-content:center;}
.title{text-align:center;font-size:14px;letter-spacing:.18em;color:rgba(226,226,232,.86);}
</style>
