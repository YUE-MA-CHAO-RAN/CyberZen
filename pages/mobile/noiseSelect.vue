<template>
  <view class="page">
    <NoiseHeader title="白噪音" @back="goBack" @add="addNoise" />

    <view class="grid">
      <NoiseCard
        v-for="n in noises"
        :key="n.key"
        :title="n.title"
        :subtitle="n.subtitle"
        :dot="n.dot"
        :selected="selected === n.key"
        @click="choose(n.key)"
      />
    </view>

    <view class="volume">
      <text class="vtitle">音量</text>
      <view class="vrow">
        <text class="vlabel">Volume</text>
        <slider class="vslider" :min="0" :max="100" :step="1" :value="volumePct" @changing="(e)=>setVolume(e.detail.value)" @change="(e)=>setVolume(e.detail.value)" />
        <text class="vval">{{ volumePct }}</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import NoiseHeader from './components/noiseSelect/NoiseHeader.vue'
import NoiseCard from './components/noiseSelect/NoiseCard.vue'

const STORAGE_KEY = 'flowspace.reading.v1'

const noises = [
  { key: 'off', title: '关闭', subtitle: '静默', dot: 'rgba(226,226,232,.22)' },
  { key: 'light', title: '轻柔', subtitle: '低强度', dot: 'rgba(0,219,233,.65)' },
  { key: 'mid', title: '均衡', subtitle: '中强度', dot: 'rgba(139,92,246,.70)' },
  { key: 'strong', title: '沉浸', subtitle: '高强度', dot: 'rgba(249,115,22,.70)' }
]

const presetToNoise = (key) => {
  if (key === 'light') return 0.06
  if (key === 'mid') return 0.1
  if (key === 'strong') return 0.14
  return 0
}

const pickPresetFromNoise = (v) => {
  const n = Math.max(0, Math.min(1, Number(v) || 0))
  if (n <= 0.01) return 'off'
  if (n < 0.08) return 'light'
  if (n < 0.12) return 'mid'
  return 'strong'
}

const selected = ref('off')
const volumePct = ref(100)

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

const choose = (key) => {
  const k = (key === 'off' || key === 'light' || key === 'mid' || key === 'strong') ? key : 'off'
  selected.value = k
  const cur = readShared() || {}
  cur.noisePreset = k
  const vol = Math.max(0, Math.min(1, Number(cur.noiseVolume) || (Number(volumePct.value) || 0) / 100 || 1))
  cur.noiseVolume = vol
  cur.noise = presetToNoise(k) * vol
  writeShared(cur)
  goBack()
}

const setVolume = (v) => {
  const pct = Math.max(0, Math.min(100, Math.round(Number(v) || 0)))
  volumePct.value = pct
  const cur = readShared() || {}
  const preset = (cur.noisePreset === 'off' || cur.noisePreset === 'light' || cur.noisePreset === 'mid' || cur.noisePreset === 'strong')
    ? cur.noisePreset
    : selected.value
  const vol = pct / 100
  cur.noisePreset = preset
  cur.noiseVolume = vol
  cur.noise = presetToNoise(preset) * vol
  writeShared(cur)
}

const addNoise = () => {
  try { uni.showToast({ title: '自定义白噪音待接入', icon: 'none' }) } catch (_) {}
}

const goBack = () => {
  try { uni.navigateBack() } catch (_) {}
}

onMounted(() => {
  const cur = readShared() || {}
  const key = (cur.noisePreset === 'off' || cur.noisePreset === 'light' || cur.noisePreset === 'mid' || cur.noisePreset === 'strong')
    ? cur.noisePreset
    : pickPresetFromNoise(cur.noise)
  selected.value = key
  const vol = Math.max(0, Math.min(1, Number(cur.noiseVolume) || 1))
  volumePct.value = Math.round(vol * 100)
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
.volume{margin-top:14px;border:1px solid rgba(255,255,255,.10);border-radius:18px;background:rgba(255,255,255,.03);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);padding:14px 14px 12px;}
.vtitle{display:block;font-size:12px;letter-spacing:.22em;color:rgba(226,226,232,.62);margin-bottom:10px;}
.vrow{display:flex;align-items:center;gap:10px;}
.vlabel{width:56px;font-size:12px;letter-spacing:.08em;color:rgba(226,226,232,.55);}
.vslider{flex:1;}
.vval{width:36px;text-align:right;font-size:12px;color:rgba(226,226,232,.78);}
</style>
