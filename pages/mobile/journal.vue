<template>
  <!-- #ifdef APP-PLUS -->
  <web-view v-if="mobileWebUrl" :src="mobileWebUrl" style="position: fixed; inset: 0; width: 100vw; height: 100vh;" />
  <!-- #endif -->

  <!-- #ifndef APP-PLUS -->
  <view :class="['ui', fontClass, uiActive ? 'ui-active' : 'ui-idle', topReveal ? 'top-reveal' : '']" @touchstart="pokeUi()">
    <BackgroundVideo ref="bgRef" :mode="state.mode" :blur="state.blur" @needPlay="playMask = true" />
    <view class="overlay"></view>

    <view class="top-zone" @click="pokeUi({ showTop: true })"></view>
    <TopSwitch :mode="state.mode" @setMode="setMode" />

    <DeckCard v-model="state.deck" :font="state.font" :mode="state.mode" @update:modelValue="queueSave" />

    <view class="bottom">
      <view class="toolbar zen" :class="[activePanel === 'font' ? 'show-font' : '', activePanel === 'tune' ? 'show-tune' : '']">
        <BottomDock :activePanel="activePanel" @toggle="togglePanel" @aux="pokeUi" />
        <FontPanel :font="state.font" @setFont="setFont" />
        <TunePanel :blur="state.blur" :noise="state.noise" @update:blur="setBlur" @update:noise="setNoise" />
      </view>
    </view>

    <view v-if="activePanel" class="panel-mask" @click="closePanels"></view>
    <PlayMask :open="playMask" @play="resumeAll" />
  </view>
  <!-- #endif -->
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import BackgroundVideo from './components/journal/BackgroundVideo.vue'
import TopSwitch from './components/journal/TopSwitch.vue'
import DeckCard from './components/journal/DeckCard.vue'
import BottomDock from './components/journal/BottomDock.vue'
import FontPanel from './components/journal/FontPanel.vue'
import TunePanel from './components/journal/TunePanel.vue'
import PlayMask from './components/journal/PlayMask.vue'

const STORAGE_KEY = 'flowspace.mobile.v1'
const STORAGE_KEY_V2 = 'flowspace.mobile.v2'

const state = reactive({
  mode: 'rain',
  blur: 10,
  noise: 0,
  font: 'sans',
  deck: ''
})

const fontClass = computed(() => (state.font === 'hand' ? 'font-hand' : state.font === 'serif' ? 'font-serif' : 'font-sans'))

const bgRef = ref(null)
const playMask = ref(false)
const activePanel = ref('')
const uiActive = ref(false)
const topReveal = ref(false)
const mobileWebUrl = ref('')

let idleHandle = 0
let topHandle = 0
let saveHandle = 0

const clamp01 = (v) => Math.min(1, Math.max(0, v))

const queueSave = () => {
  clearTimeout(saveHandle)
  saveHandle = setTimeout(() => {
    try { uni.setStorageSync(STORAGE_KEY, JSON.stringify(state)) } catch (_) {}
  }, 120)
}

const loadState = () => {
  try {
    const raw = uni.getStorageSync(STORAGE_KEY) || uni.getStorageSync(STORAGE_KEY_V2)
    if (!raw) return
    const s = JSON.parse(raw)
    if (s && typeof s === 'object') Object.assign(state, s)
  } catch (_) {}
}

const pokeUi = (opts = {}) => {
  const { showTop = false } = opts
  uiActive.value = true
  clearTimeout(idleHandle)
  idleHandle = setTimeout(() => { uiActive.value = false }, 2200)
  if (showTop) {
    topReveal.value = true
    clearTimeout(topHandle)
    topHandle = setTimeout(() => { topReveal.value = false }, 2000)
  }
}

const closePanels = () => {
  activePanel.value = ''
}

const togglePanel = (which) => {
  if (which !== 'font' && which !== 'tune') return
  activePanel.value = activePanel.value === which ? '' : which
  pokeUi()
}

const setMode = (m) => {
  state.mode = m === 'rain' ? 'rain' : 'star'
  queueSave()
  pokeUi({ showTop: true })
}

const setFont = (f) => {
  state.font = f === 'hand' ? 'hand' : f === 'serif' ? 'serif' : 'sans'
  queueSave()
  pokeUi()
  closePanels()
}

const setBlur = (v) => {
  state.blur = Math.max(0, Math.min(26, Number(v) || 0))
  queueSave()
  pokeUi()
}

const setNoise = async (v) => {
  state.noise = clamp01(Number(v) || 0)
  await applyAudio()
  queueSave()
  pokeUi()
}

let audioCtx = null
let noiseGain = null
let noiseNode = null

const ensureAudio = async () => {
  if (audioCtx) return
  const Ctx = window.AudioContext || window.webkitAudioContext
  if (!Ctx) return
  audioCtx = new Ctx()
  noiseGain = audioCtx.createGain()
  noiseGain.gain.value = 0
  const bufferSize = 2 * audioCtx.sampleRate
  const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate)
  const output = noiseBuffer.getChannelData(0)
  for (let i = 0; i < bufferSize; i++) output[i] = (Math.random() * 2 - 1) * 0.6
  noiseNode = audioCtx.createBufferSource()
  noiseNode.buffer = noiseBuffer
  noiseNode.loop = true
  noiseNode.connect(noiseGain)
  const master = audioCtx.createGain()
  master.gain.value = 0.8
  noiseGain.connect(master)
  master.connect(audioCtx.destination)
  noiseNode.start()
}

const applyAudio = async () => {
  await ensureAudio()
  if (!audioCtx || !noiseGain) return
  try { if (audioCtx.state === 'suspended') await audioCtx.resume() } catch (_) {}
  noiseGain.gain.setTargetAtTime(clamp01(state.noise) * 0.45, audioCtx.currentTime, 0.03)
}

const resumeAll = async () => {
  playMask.value = false
  pokeUi()
  try { await applyAudio() } catch (_) {}
  try { await bgRef.value?.play?.() } catch (_) {}
}

onMounted(() => {
  // #ifdef APP-PLUS
  try {
    mobileWebUrl.value = plus.io.convertLocalFileSystemURL('_www/static/flowspace-mobile.html')
  } catch (_) {
    mobileWebUrl.value = '/static/flowspace-mobile.html'
  }
  return
  // #endif
  loadState()
  pokeUi()
  applyAudio().catch(() => {})
  setTimeout(() => { uiActive.value = false }, 60)
})

onBeforeUnmount(() => {
  clearTimeout(idleHandle)
  clearTimeout(topHandle)
  clearTimeout(saveHandle)
})
</script>

<style src="./components/journal/styles.css"></style>
