<template>
  <!-- #ifdef APP-PLUS -->
  <web-view v-if="useMobileWebView" :src="mobileWebUrl" style="position: fixed; inset: 0; width: 100vw; height: 100vh;" />
  <!-- #endif -->

  <view v-else :class="['fs-root', isTouch ? 'fs-touch' : '']">
    <FlowSpaceCanvas :mode="state.mode" :rain="state.rain" :blur="state.blur" :channel0="state.channel0" :mobile="isTouch" />

    <!-- #ifdef APP-PLUS -->
    <cover-view v-if="useCoverUI" class="fs-cover-ui">
      <cover-view class="fs-cover-top">
        <cover-view class="fs-cover-top-pill">
          <cover-view
            class="fs-cover-top-btn"
            :class="state.mode === 'rain' ? 'fs-cover-active' : ''"
            @tap="setMode('rain')"
          >RAIN</cover-view>
          <cover-view class="fs-cover-top-divider"></cover-view>
          <cover-view
            class="fs-cover-top-btn"
            :class="state.mode === 'star' ? 'fs-cover-active' : ''"
            @tap="setMode('star')"
          >SNOW</cover-view>
        </cover-view>
      </cover-view>

      <cover-view class="fs-cover-center">
        <cover-view class="fs-cover-card">
          <cover-view class="fs-cover-card-inner"></cover-view>
        </cover-view>
      </cover-view>

      <cover-view class="fs-cover-bottom">
        <cover-view class="fs-cover-bottom-pill">
          <cover-view class="fs-cover-mini-btn" @tap="adjustRain(-0.05)">R-</cover-view>
          <cover-view class="fs-cover-mini-btn" @tap="adjustRain(0.05)">R+</cover-view>
          <cover-view class="fs-cover-mini-btn" @tap="adjustBlur(-1)">B-</cover-view>
          <cover-view class="fs-cover-mini-btn" @tap="adjustBlur(1)">B+</cover-view>
        </cover-view>
      </cover-view>
    </cover-view>
    <!-- #endif -->

    <template v-if="!useCoverUI">
      <view class="fs-top-zone zen-hover-zone">
        <view class="zen-hover-reveal">
          <view class="fs-top-pill glass-surface">
            <button
              class="fs-top-btn font-label-sm text-label-sm"
              :class="state.mode === 'rain' ? 'text-primary' : 'text-on-surface-variant'"
              @click="setMode('rain')"
            >
              <FlowIcon name="rain" :size="iconSizeTop" />
              <text>Rain</text>
            </button>
            <view class="fs-top-divider"></view>
            <button
              class="fs-top-btn font-label-sm text-label-sm"
              :class="state.mode === 'star' ? 'text-primary' : 'text-on-surface-variant'"
              @click="setMode('star')"
            >
              <FlowIcon name="snow" :size="iconSizeTop" />
              <text>Star</text>
            </button>
          </view>
        </view>
      </view>

      <view class="fs-main">
        <view class="fs-card glass-surface">
          <view class="fs-card-inner">
            <textarea
              v-model="state.deck"
              class="fs-textarea text-body-lg"
              :class="deckFontClass"
              placeholder="building things is a metaphor of real life, in many ways, dreams, goals, challenges."
              @input="queueSave"
            ></textarea>

            <view class="fs-card-footer">
              <view class="fs-footer-left">
                <button class="zen-ui fs-icon-btn text-on-surface-variant" @click="openMixer">
                  <FlowIcon name="tune" :size="iconSizeTune" />
                </button>
                <ZenTimer :progress="timerProgress" @toggle="toggleTimer" />
              </view>
              <view class="fs-footer-right">
                <button class="zen-ui font-label-sm text-label-sm fs-action-btn text-on-surface-variant" @click="downloadTxt">
                  <FlowIcon name="save" :size="iconSizeAction" />
                  <text>Save</text>
                </button>
                <button class="zen-ui font-label-sm text-label-sm fs-action-btn text-on-surface-variant" @click="clearAll">
                  <FlowIcon name="trash" :size="iconSizeAction" />
                  <text>Release</text>
                </button>
              </view>
            </view>
          </view>
        </view>
      </view>

      <view class="fs-bottom-nav">
        <view class="fs-nav-pill glass-surface zen-ui">
          <button class="fs-nav-btn text-on-surface" @click="downloadTxt">
            <FlowIcon name="save" :size="iconSizeNav" />
          </button>
          <view class="fs-nav-center text-primary">
            <FlowIcon name="spark" :size="iconSizeNav" />
          </view>
          <button class="fs-nav-btn text-on-surface" @click="openMixer">
            <FlowIcon name="tune" :size="iconSizeNav" />
          </button>
        </view>
      </view>

      <VibeMixer
        :open="mixerOpen"
        :rain="state.rain"
        :blur="state.blur"
        :noise="state.noise"
        :blend="state.blend"
        :channel0="state.channel0"
        :font="state.font"
        :minutes="state.minutes"
        @close="closeMixer"
        @start="startTimer"
        @update:rain="(v) => { state.rain = clamp01(v); queueSave(); applyAudio(); }"
        @update:blur="(v) => { state.blur = Number(v) || 0; queueSave(); }"
        @update:noise="(v) => { state.noise = clamp01(v); queueSave(); applyAudio(); }"
        @update:blend="(v) => { state.blend = clamp01(v); queueSave(); applyAudio(); }"
        @update:channel0="(v) => { state.channel0 = Number(v) || 0; queueSave(); }"
        @update:font="(v) => { state.font = v; queueSave(); }"
        @update:minutes="(v) => { state.minutes = Math.max(1, Math.min(180, Number(v) || 25)); queueSave(); }"
      />
    </template>
  </view>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import FlowSpaceCanvas from './components/FlowSpaceCanvas.vue'
import VibeMixer from './components/VibeMixer.vue'
import ZenTimer from './components/ZenTimer.vue'
import FlowIcon from './components/FlowIcon.vue'

const STORAGE_KEY = 'flowspace.v1'
const clamp01 = (v) => Math.min(1, Math.max(0, v))

const state = reactive({
  mode: 'rain',
  font: 'sans',
  rain: 0.60,
  blur: 6,
  noise: 0.0,
  blend: 0.35,
  channel0: 0,
  minutes: 25,
  deck: '',
  timerRunning: false,
  timerEndsAt: 0
})

const mixerOpen = ref(false)
const isTouch = ref(false)
const useCoverUI = ref(false)
const useMobileWebView = ref(false)
const mobileWebUrl = ref('/static/flowspace-mobile.html')
const iconSizeTop = computed(() => (isTouch.value ? 16 : 18))
const iconSizeTune = computed(() => (isTouch.value ? 18 : 20))
const iconSizeAction = computed(() => (isTouch.value ? 16 : 18))
const iconSizeNav = computed(() => (isTouch.value ? 18 : 20))

let saveHandle = 0
const queueSave = () => {
  clearTimeout(saveHandle)
  saveHandle = setTimeout(() => {
    try { uni.setStorageSync(STORAGE_KEY, JSON.stringify(state)) } catch (_) {}
  }, 120)
}

const loadState = () => {
  try {
    const raw = uni.getStorageSync(STORAGE_KEY)
    if (!raw) return
    const s = JSON.parse(raw)
    if (s && typeof s === 'object') Object.assign(state, s)
  } catch (_) {}
}

const deckFontClass = computed(() => (state.font === 'hand' ? 'font-hand' : state.font === 'serif' ? 'font-serif' : 'font-sans'))

const setMode = (m) => {
  state.mode = m
  queueSave()
}

const openMixer = async () => {
  mixerOpen.value = true
  await applyAudio()
}
const closeMixer = () => {
  mixerOpen.value = false
}

const downloadTxt = () => {
  // #ifdef H5
  const blob = new Blob([state.deck || ''], { type: 'text/plain;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'flowspace.txt'
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(a.href), 500)
  // #endif
  // #ifndef H5
  uni.showToast({ title: '仅 H5 支持导出', icon: 'none' })
  // #endif
}

const clearAll = () => {
  try { uni.removeStorageSync(STORAGE_KEY) } catch (_) {}
  state.deck = ''
  state.timerRunning = false
  state.timerEndsAt = 0
  queueSave()
}

let audioCtx = null
let noiseNode = null
let noiseGain = null
let musicGain = null
let musicFilter = null
let musicOscA = null
let musicOscB = null

const ensureAudio = async () => {
  // #ifdef H5
  if (audioCtx) return
  const Ctx = window.AudioContext || window.webkitAudioContext
  audioCtx = new Ctx()

  noiseGain = audioCtx.createGain()
  noiseGain.gain.value = 0
  musicGain = audioCtx.createGain()
  musicGain.gain.value = 0
  musicFilter = audioCtx.createBiquadFilter()
  musicFilter.type = 'lowpass'
  musicFilter.frequency.value = 1200
  musicFilter.Q.value = 0.4

  const bufferSize = 2 * audioCtx.sampleRate
  const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate)
  const output = noiseBuffer.getChannelData(0)
  for (let i = 0; i < bufferSize; i++) output[i] = (Math.random() * 2 - 1) * 0.6
  noiseNode = audioCtx.createBufferSource()
  noiseNode.buffer = noiseBuffer
  noiseNode.loop = true
  noiseNode.connect(noiseGain)

  musicOscA = audioCtx.createOscillator()
  musicOscA.type = 'sine'
  musicOscA.frequency.value = 110
  musicOscB = audioCtx.createOscillator()
  musicOscB.type = 'triangle'
  musicOscB.frequency.value = 220
  const musicMix = audioCtx.createGain()
  musicMix.gain.value = 0.32
  musicOscA.connect(musicMix)
  musicOscB.connect(musicMix)
  musicMix.connect(musicFilter)
  musicFilter.connect(musicGain)

  const master = audioCtx.createGain()
  master.gain.value = 0.65
  noiseGain.connect(master)
  musicGain.connect(master)
  master.connect(audioCtx.destination)

  noiseNode.start()
  musicOscA.start()
  musicOscB.start()
  // #endif
}

const applyAudio = async () => {
  // #ifdef H5
  await ensureAudio()
  if (!audioCtx) return
  const n = clamp01(state.noise)
  const b = clamp01(state.blend)
  noiseGain.gain.setTargetAtTime(n * 0.55, audioCtx.currentTime, 0.03)
  musicGain.gain.setTargetAtTime(b * 0.35, audioCtx.currentTime, 0.03)
  const f = 350 + b * 4800
  musicFilter.frequency.setTargetAtTime(f, audioCtx.currentTime, 0.04)
  // #endif
}

const startTimer = () => {
  const mins = Math.max(1, Math.min(180, Number(state.minutes || 25)))
  state.minutes = mins
  const now = Date.now()
  state.timerRunning = true
  state.timerEndsAt = now + mins * 60 * 1000
  queueSave()
}

const toggleTimer = () => {
  if (!state.timerRunning) return startTimer()
  state.timerRunning = false
  state.timerEndsAt = 0
  queueSave()
}

const timerProgress = computed(() => {
  if (!state.timerRunning || !state.timerEndsAt) return 0
  const now = Date.now()
  const total = state.minutes * 60 * 1000
  const left = Math.max(0, state.timerEndsAt - now)
  if (left <= 0) return 0
  return total > 0 ? left / total : 0
})

const tick = () => {
  if (state.timerRunning && state.timerEndsAt > 0 && Date.now() >= state.timerEndsAt) {
    state.timerRunning = false
    state.timerEndsAt = 0
    queueSave()
  }
  // #ifdef H5
  requestAnimationFrame(tick)
  // #endif
}

onMounted(async () => {
  try {
    const sys = uni.getSystemInfoSync()
    isTouch.value = (sys.windowWidth || 0) <= 820
  } catch (_) {}
  // #ifdef APP-PLUS
  useCoverUI.value = isTouch.value
  useMobileWebView.value = isTouch.value
  if (useMobileWebView.value) {
    try {
      mobileWebUrl.value = plus.io.convertLocalFileSystemURL('_www/static/flowspace-mobile.html')
    } catch (_) {
      mobileWebUrl.value = '/static/flowspace-mobile.html'
    }
    return
  }
  // #endif
  // #ifdef H5
  try { document.documentElement.classList.add('dark') } catch (_) {}
  // #endif
  loadState()
  // #ifdef H5
  tick()
  // #endif
  // #ifndef H5
  setInterval(() => {
    if (state.timerRunning && state.timerEndsAt > 0 && Date.now() >= state.timerEndsAt) {
      state.timerRunning = false
      state.timerEndsAt = 0
      queueSave()
    }
  }, 500)
  // #endif
})

const adjustRain = (delta) => {
  state.rain = clamp01((Number(state.rain) || 0) + delta)
  queueSave()
}

const adjustBlur = (delta) => {
  state.blur = Math.max(0, Math.min(30, (Number(state.blur) || 0) + delta))
  queueSave()
}
</script>

<style>
page {
  background: #111318;
}
</style>
