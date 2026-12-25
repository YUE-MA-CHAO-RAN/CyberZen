<template>
  <view class="page">
    <ThemeHeader title="导入图书" @back="goBack" @add="noop" />
    <web-view v-if="src" :src="src" @message="onMsg" style="position: fixed; left: 0; right: 0; top: 0; bottom: 0;" />
  </view>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { onBackPress } from '@dcloudio/uni-app'
import ThemeHeader from './components/themeSelect/ThemeHeader.vue'

const src = ref('')

const noop = () => {}

const goBack = () => {
  try { src.value = '' } catch (_) {}
  try {
    uni.navigateBack({
      delta: 1,
      fail: () => {
        try { uni.reLaunch({ url: '/pages/mobile/myBooks' }) } catch (_) {}
      }
    })
  } catch (_) {
    try { uni.reLaunch({ url: '/pages/mobile/myBooks' }) } catch (_) {}
  }
}

onBackPress(() => {
  try {
    const pages = typeof getCurrentPages === 'function' ? getCurrentPages() : []
    if (pages && pages.length > 1) return false
  } catch (_) {}
  goBack()
  return true
})

const onMsg = (e) => {
  try {
    const data = e && e.detail && Array.isArray(e.detail.data) ? e.detail.data[0] : null
    if (data && data.type === 'imported') {
      goBack()
    }
  } catch (_) {}
}

onMounted(() => {
  const v = Date.now()
  src.value = `/static/reading-import.html?v=${v}#${v}`
})
</script>

<style>
page{background:#111318;}
.page{
  min-height:100vh;
  background:#111318;
}
</style>
