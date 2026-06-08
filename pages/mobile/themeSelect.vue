<template>
  <view class="page">
    <ThemeHeader title="背景主题" @back="goBack" @add="addTheme" />

    <view class="grid">
      <ThemeCard
        v-for="t in themes"
        :key="t.key"
        :title="t.title"
        :subtitle="t.subtitle"
        :dot="t.dot"
        :selected="selected === t.key"
        :full="t.full"
        @click="choose(t.key)"
      />
    </view>
  </view>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import ThemeHeader from './components/themeSelect/ThemeHeader.vue'
import ThemeCard from './components/themeSelect/ThemeCard.vue'

const STORAGE_KEY = 'flowspace.reading.v1'

const themes = [
  { key: 'bright', title: '亮色主题', subtitle: '清墨', dot: '#3b82f6', full: false },
  { key: 'girl', title: '少女和羊', subtitle: '清墨', dot: '#0f3a35', full: false },
  { key: 'zen', title: '和风物语', subtitle: '清墨', dot: '#e08a3c', full: true }
]

const selected = ref('bright')

const readShared = () => {
  try {
    // #ifdef APP-PLUS
    const raw = plus.storage.getItem(STORAGE_KEY)
    // #endif
    // #ifndef APP-PLUS
    const raw = uni.getStorageSync(STORAGE_KEY)
    // #endif
    if (!raw) return null
    return JSON.parse(raw)
  } catch (_) {
    return null
  }
}

const writeShared = (obj) => {
  try {
    const raw = JSON.stringify(obj)
    // #ifdef APP-PLUS
    plus.storage.setItem(STORAGE_KEY, raw)
    // #endif
    // #ifndef APP-PLUS
    uni.setStorageSync(STORAGE_KEY, raw)
    // #endif
  } catch (_) {}
}

const clamp01 = (v) => Math.max(0, Math.min(1, Number(v) || 0))

const applyPresetToState = (s, key) => {
  const k = (key === 'girl' || key === 'zen' || key === 'bright') ? key : 'bright'
  s.themePreset = k
  if (k === 'girl') {
    s.mode = 'star'
    s.blur = 14
    s.noise = 0.12
  } else if (k === 'zen') {
    s.mode = 'rain'
    s.blur = 12
    s.noise = 0.08
  } else {
    s.mode = 'rain'
    s.blur = 8
    s.noise = 0.06
  }
  s.blur = Math.max(0, Math.min(26, Number(s.blur) || 0))
  s.noise = clamp01(s.noise)
  return s
}

const choose = (key) => {
  selected.value = (key === 'girl' || key === 'zen' || key === 'bright') ? key : 'bright'
  const cur = readShared() || {}
  const next = applyPresetToState(cur, selected.value)
  writeShared(next)
  goBack()
}

const addTheme = () => {
  try { uni.showToast({ title: '自定义主题待接入', icon: 'none' }) } catch (_) {}
}

const goBack = () => {
  try { uni.navigateBack() } catch (_) {}
}

onMounted(() => {
  const cur = readShared()
  const k = cur && (cur.themePreset === 'girl' || cur.themePreset === 'zen' || cur.themePreset === 'bright') ? cur.themePreset : 'bright'
  selected.value = k
})
</script>

<style>
page{background:#111318;}
.page{
  min-height:100vh;
  background:
    radial-gradient(900px 520px at 30% 12%, rgba(0,219,233,.12), rgba(0,219,233,0) 58%),
    radial-gradient(780px 520px at 74% 36%, rgba(226,226,232,.10), rgba(226,226,232,0) 62%),
    #111318;
  padding:0 18px calc(22px + env(safe-area-inset-bottom, 0px));
}
.grid{display:grid;grid-template-columns:repeat(2, 1fr);gap:14px;padding-top:12px;}
</style>
