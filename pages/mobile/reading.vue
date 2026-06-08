<template>
  <!-- #ifdef APP-PLUS -->
  <web-view v-if="readingWebUrl" :src="readingWebUrl" @message="onWebMessage" style="position: fixed; inset: 0; width: 100vw; height: 100vh;" />
  <!-- #endif -->

  <!-- #ifndef APP-PLUS -->
  <view :class="['ui', fontClass, uiActive ? 'ui-active' : 'ui-idle', topReveal ? 'top-reveal' : '']" @touchstart="pokeUi()">
    <BgMedia ref="bgRef" :mode="state.mode" :blur="state.blur" @needPlay="playMask = true" />
    <view class="overlay"></view>

    <view class="top-zone" @click="pokeUi({ showTop: true })"></view>

    <ReaderCard
      ref="readerRef"
      :font="state.font"
      :fontSize="state.fontSize"
      :lineHeight="state.lineHeight"
      :glassOpacity="state.glassOpacity"
      :chapterIndex="state.chapterIndex"
      :progress="state.progress"
      @setChapter="setChapter"
      @setProgress="setProgress"
      @tapReader="revealToolbar"
    />

    <view class="sheet" :class="sheetOpen ? 'open' : ''">
      <view
        class="sheet-handle"
        @click="toggleSheet"
        @touchstart="onSheetTouchStart"
        @touchmove="onSheetTouchMove"
        @touchend="onSheetTouchEnd"
      >
        <view class="sheet-bar"></view>
      </view>

      <view class="sheet-body zen" :class="[activePanel === 'tune' ? 'show-tune' : '', activePanel === 'list' ? 'show-list' : '', activePanel === 'detail' ? 'show-detail' : '']">
        <view class="sheet-scroll">
          <view v-if="activePanel === 'tune'" class="sheet-grid">
            <button class="sheet-item" @click="goThemeSelect">
            <view class="sheet-ic">
              <FlowIcon :name="state.mode === 'rain' ? 'rain' : 'snow'" :size="22" :color="state.mode === 'rain' ? '#00dbe9' : '#e2e2e8'" />
            </view>
            <text class="sheet-txt">主题</text>
            </button>
            <button :class="['sheet-item', moreSub === 'blur' ? 'on' : '']" @click="openMoreSub('blur')">
            <view class="sheet-ic">
              <FlowIcon name="cloud" :size="22" color="#e2e2e8" />
            </view>
            <text class="sheet-txt">背景雾化</text>
            </button>
            <button :class="['sheet-item', moreSub === 'opacity' ? 'on' : '']" @click="openMoreSub('opacity')">
            <view class="sheet-ic">
              <FlowIcon name="air" :size="22" color="#e2e2e8" />
            </view>
            <text class="sheet-txt">透明度</text>
            </button>
            <button class="sheet-item" @click="goNoiseSelect">
            <view class="sheet-ic">
              <FlowIcon name="wind" :size="22" color="#e2e2e8" />
            </view>
            <text class="sheet-txt">白噪音</text>
            </button>
            <button :class="['sheet-item', moreSub === 'font' ? 'on' : '']" @click="openMoreSub('font')">
            <view class="sheet-ic">
              <FlowIcon name="edit_note" :size="22" color="#e2e2e8" />
            </view>
            <text class="sheet-txt">字体</text>
            </button>
            <button :class="['sheet-item', moreSub === 'size' ? 'on' : '']" @click="openMoreSub('size')">
            <view class="sheet-ic">
              <FlowIcon name="menu_book" :size="22" color="#e2e2e8" />
            </view>
            <text class="sheet-txt">字号</text>
            </button>
            <button :class="['sheet-item', moreSub === 'para' ? 'on' : '']" @click="openMoreSub('para')">
            <view class="sheet-ic">
              <FlowIcon name="tune" :size="22" color="#e2e2e8" />
            </view>
            <text class="sheet-txt">行段</text>
            </button>

            <button class="sheet-item" @click="locateProgress">
            <view class="sheet-ic">
              <FlowIcon name="spark" :size="22" color="#e2e2e8" />
            </view>
            <text class="sheet-txt">定位</text>
            </button>
            <button :class="['sheet-item', flipMode ? 'on' : '']" @click="toggleFlip">
            <view class="sheet-ic">
              <FlowIcon name="arrow_forward" :size="22" color="#e2e2e8" />
            </view>
            <text class="sheet-txt">上下翻页</text>
            </button>
            <button :class="['sheet-item', simPage ? 'on' : '']" @click="toggleSimPage">
            <view class="sheet-ic">
              <FlowIcon name="menu" :size="22" color="#e2e2e8" />
            </view>
            <text class="sheet-txt">仿真翻页</text>
            </button>
            <button class="sheet-item" @click="searchText">
            <view class="sheet-ic">
              <FlowIcon name="dots" :size="22" color="#e2e2e8" />
            </view>
            <text class="sheet-txt">全文搜索</text>
            </button>
          </view>

          <view v-if="activePanel === 'tune' && moreSub" class="more-sub">
            <view class="more-inline">
              <view v-if="moreSub === 'blur'" class="more-block">
                <text class="more-label">背景雾化</text>
                <view class="srow">
                  <text class="label">Blur</text>
                  <slider class="slider" :min="0" :max="26" :step="1" :value="state.blur" @changing="(e)=>setBlur(e.detail.value)" @change="(e)=>setBlur(e.detail.value)" />
                  <text class="val">{{ state.blur }}</text>
                </view>
              </view>

              <view v-else-if="moreSub === 'opacity'" class="more-block">
                <text class="more-label">小说透明度</text>
                <view class="srow">
                  <text class="label">Alpha</text>
                  <slider class="slider" :min="0" :max="15" :step="1" :value="Math.round(state.glassOpacity * 100)" @changing="(e)=>setGlassOpacity(e.detail.value)" @change="(e)=>setGlassOpacity(e.detail.value)" />
                  <text class="val">{{ Math.round(state.glassOpacity * 100) }}%</text>
                </view>
              </view>

              <view v-else-if="moreSub === 'font'" class="more-block">
              <text class="more-label">字体</text>
              <view class="fontseg" role="group" aria-label="Font">
                <button class="fontbtn" :class="state.font === 'hand' ? 'active' : ''" @click="setFont('hand')">
                  <text class="cn">手写</text>
                  <text class="en">HAND</text>
                </button>
                <button class="fontbtn" :class="state.font === 'serif' ? 'active' : ''" @click="setFont('serif')">
                  <text class="cn">衬线</text>
                  <text class="en">SERIF</text>
                </button>
                <button class="fontbtn" :class="state.font === 'sans' ? 'active' : ''" @click="setFont('sans')">
                  <text class="cn">无衬线</text>
                  <text class="en">SANS</text>
                </button>
              </view>
              </view>

              <view v-else-if="moreSub === 'size'" class="more-row">
                <text class="more-label">字号</text>
                <button class="more-chip" @click="cycleFontSize">{{ state.fontSize }}</button>
              </view>

              <view v-else class="more-row">
                <text class="more-label">行距</text>
                <button class="more-chip" @click="cycleLineHeight">{{ state.lineHeight }}</button>
              </view>
            </view>
          </view>
        </view>

          <view class="panel panel-detail">
            <view class="panel-inner">
              <view class="drow">
                <text class="dlabel">阅读进度</text>
                <text class="dval">{{ Math.round(state.progress * 100) }}%</text>
              </view>
              <view class="drow">
                <text class="dlabel">当前章节</text>
                <text class="dval">CH {{ state.chapterIndex + 1 }}</text>
              </view>
              <view class="drow">
                <text class="dlabel">字号 / 行距</text>
                <text class="dval">{{ state.fontSize }} / {{ state.lineHeight }}</text>
              </view>
            </view>
          </view>

          <LibraryPanel v-if="activePanel === 'list'" :open="true" :chapterIndex="state.chapterIndex" @setChapter="setChapterAndCloseSheet" />
        </view>

        <view class="sheet-tabs">
          <button class="sheet-tab" :class="activePanel === 'detail' ? 'on' : ''" @click="openPanel('detail')">详情</button>
          <button class="sheet-tab" :class="activePanel === 'list' ? 'on' : ''" @click="openPanel('list')">目录</button>
          <button class="sheet-tab" :class="activePanel === 'tune' ? 'on' : ''" @click="openPanel('tune')">更多</button>
        </view>
      </view>
    </view>

    <view v-if="sheetOpen || activePanel" class="sheet-mask" @click="closeSheet"></view>
    <PlayMask :open="playMask" @play="resumeAll" />
  </view>
  <!-- #endif -->
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { onBackPress, onHide, onLoad, onShow } from '@dcloudio/uni-app'
import FlowIcon from '../index/components/FlowIcon.vue'
import ReaderCard from './components/reading/ReaderCard.vue'
import LibraryPanel from './components/reading/LibraryPanel.vue'

// #ifndef APP-PLUS
import BgMedia from './components/reading/BgMedia.vue'
import PlayMask from './components/reading/PlayMask.vue'
// #endif

const STORAGE_KEY = 'flowspace.reading.v1'

const state = reactive({
  mode: 'rain',
  themePreset: 'bright',
  blur: 10,
  glassOpacity: 0.05,
  noise: 0,
  font: 'sans',
  fontSize: 15,
  lineHeight: 1.8,
  chapterIndex: 0,
  progress: 0
})

const clamp01 = (v) => Math.min(1, Math.max(0, v))

const bgFilter = computed(() => `blur(${Math.round(state.blur)}px) saturate(1.05)`)
const fontClass = computed(() => (state.font === 'hand' ? 'font-hand' : state.font === 'serif' ? 'font-serif' : 'font-sans'))

const bgRef = ref(null)
const readerRef = ref(null)
const playMask = ref(false)
const activePanel = ref('')
const sheetOpen = ref(false)
const moreSub = ref('')
const uiActive = ref(false)
const topReveal = ref(false)
const readingWebUrl = ref('')
const routeBookId = ref('')
const routeChapter = ref('')
const routeProg = ref('')
const webBase = ref('')
const lastSetBookId = ref('')

const flushReadingState = () => {
  try {
    if (typeof plus === 'undefined' || !plus.webview) return
    const cur = plus.webview.currentWebview && plus.webview.currentWebview()
    const kids = cur && typeof cur.children === 'function' ? cur.children() : []
    const child = kids && kids.length ? kids[kids.length - 1] : null
    if (child && typeof child.evalJS === 'function') {
      child.evalJS("try{window.FlowReadingStorage&&FlowReadingStorage.flushSave&&FlowReadingStorage.flushSave()}catch(_){ }")
    }
  } catch (_) {}
}

let sysUiTimer = 0
let lastSysUiSig = ''
let sysUiVisListener = null

const runOnUiThread = (fn) => {
  try {
    if (typeof plus === 'undefined' || !plus.android) return false
    const main = plus.android.runtimeMainActivity()
    if (!main || typeof main.runOnUiThread !== 'function') return false
    const Runnable = plus.android.implements('java.lang.Runnable', { run: fn })
    main.runOnUiThread(new Runnable())
    return true
  } catch (_) {}
  return false
}

const setSystemNavHidden = (on) => {
  try {
    if (typeof plus === 'undefined' || !plus.android) return false
    if (!plus.os || plus.os.name !== 'Android') return false
    const applyFlags = () => {
      try {
        const main = plus.android.runtimeMainActivity()
        const win = main.getWindow()
        const decor = win.getDecorView()
        try { plus.android.importClass(win) } catch (_) {}
        plus.android.importClass(decor)
        let sdk = 0
        try {
          const BuildVersion = plus.android.importClass('android.os.Build$VERSION')
          sdk = Number(BuildVersion.SDK_INT) || 0
        } catch (_) {}
        if (sdk >= 30) {
          try {
            const Type = plus.android.importClass('android.view.WindowInsets$Type')
            const WindowInsetsController = plus.android.importClass('android.view.WindowInsetsController')
            const controller = win.getInsetsController()
            if (controller) {
              try { if (typeof win.setDecorFitsSystemWindows === 'function') win.setDecorFitsSystemWindows(false) } catch (_) {}
              if (on) {
                controller.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE)
                controller.hide(Type.navigationBars())
              } else {
                controller.show(Type.navigationBars())
              }
              return
            }
          } catch (_) {}
        }
        const View = plus.android.importClass('android.view.View')
        if (on) {
          const flags =
            View.SYSTEM_UI_FLAG_LAYOUT_STABLE |
            View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION |
            View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN |
            View.SYSTEM_UI_FLAG_HIDE_NAVIGATION |
            View.SYSTEM_UI_FLAG_FULLSCREEN |
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
          decor.setSystemUiVisibility(flags)
          try {
            if (!sysUiVisListener) {
              sysUiVisListener = plus.android.implements('android.view.View$OnSystemUiVisibilityChangeListener', {
                onSystemUiVisibilityChange: () => {
                  try { if (readPrefs && (readPrefs() || {}).hideNavBar) setSystemNavHidden(true) } catch (_) {}
                }
              })
            }
            if (typeof decor.setOnSystemUiVisibilityChangeListener === 'function') decor.setOnSystemUiVisibilityChangeListener(sysUiVisListener)
          } catch (_) {}
        } else {
          decor.setSystemUiVisibility(View.SYSTEM_UI_FLAG_VISIBLE)
          try { if (typeof decor.setOnSystemUiVisibilityChangeListener === 'function') decor.setOnSystemUiVisibilityChangeListener(null) } catch (_) {}
        }
      } catch (_) {}
    }
    if (runOnUiThread(applyFlags)) return true
    applyFlags()
    return true
  } catch (_) {}
  return false
}

const readPrefs = () => {
  try {
    if (typeof plus === 'undefined' || !plus.storage) return null
    const raw = plus.storage.getItem(STORAGE_KEY)
    if (!raw) return null
    const s = JSON.parse(raw)
    if (!s || typeof s !== 'object') return null
    return {
      hideStatusBar: !!s.hideStatusBar,
      hideNavBar: !!s.hideNavBar,
      keepAwake: !!s.keepAwake
    }
  } catch (_) {}
  return null
}

const applySystemUi = (prefs) => {
  try {
    if (typeof plus === 'undefined') return
    try { if (plus.navigator && typeof plus.navigator.setFullscreen === 'function') plus.navigator.setFullscreen(!!prefs.hideStatusBar) } catch (_) {}
    try { setSystemNavHidden(!!prefs.hideNavBar) } catch (_) {}
    try { if (plus.device && typeof plus.device.setWakelock === 'function') plus.device.setWakelock(!!prefs.keepAwake) } catch (_) {}
  } catch (_) {}
}

const refreshSystemUi = () => {
  const prefs = readPrefs() || { hideStatusBar: false, hideNavBar: false, keepAwake: false }
  const sig = `${prefs.hideStatusBar ? 1 : 0}|${prefs.hideNavBar ? 1 : 0}|${prefs.keepAwake ? 1 : 0}`
  if (sig === lastSysUiSig) return
  lastSysUiSig = sig
  applySystemUi(prefs)
  if (prefs.hideNavBar) {
    setTimeout(() => { try { setSystemNavHidden(true) } catch (_) {} }, 120)
  }
}

const restoreSystemUi = () => {
  lastSysUiSig = ''
  try {
    if (typeof plus === 'undefined') return
    try { if (plus.navigator && typeof plus.navigator.setFullscreen === 'function') plus.navigator.setFullscreen(false) } catch (_) {}
    try { setSystemNavHidden(false) } catch (_) {}
    try { if (plus.device && typeof plus.device.setWakelock === 'function') plus.device.setWakelock(false) } catch (_) {}
  } catch (_) {}
}

let sheetStartY = 0
let sheetDy = 0

let idleHandle = 0
let topHandle = 0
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
    state.themePreset = (state.themePreset === 'girl' || state.themePreset === 'zen' || state.themePreset === 'bright') ? state.themePreset : 'bright'
    state.progress = clamp01(state.progress)
    state.fontSize = Math.max(12, Math.min(22, Number(state.fontSize) || 15))
    state.lineHeight = Math.max(1.4, Math.min(2.3, Number(state.lineHeight) || 1.8))
    const go = Number(state.glassOpacity)
    state.glassOpacity = Number.isFinite(go) ? Math.max(0, Math.min(0.15, go)) : 0.05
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

const openPanel = (which) => {
  if (which !== 'tune' && which !== 'list' && which !== 'detail') return
  sheetOpen.value = true
  activePanel.value = which
  if (which !== 'tune') moreSub.value = ''
  pokeUi()
}

const revealToolbar = () => {
  if (!sheetOpen.value) {
    sheetOpen.value = true
    activePanel.value = 'tune'
    moreSub.value = ''
  } else if (!activePanel.value) {
    activePanel.value = 'tune'
  }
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
}

const cycleFontSize = () => {
  const opts = [14, 15, 16, 18]
  const cur = Number(state.fontSize) || 15
  const idx = Math.max(0, opts.indexOf(cur))
  state.fontSize = opts[(idx + 1) % opts.length]
  queueSave()
  pokeUi()
}

const cycleLineHeight = () => {
  const opts = [1.6, 1.8, 2.0]
  const cur = Number(state.lineHeight) || 1.8
  const idx = Math.max(0, opts.indexOf(cur))
  state.lineHeight = opts[(idx + 1) % opts.length]
  queueSave()
  pokeUi()
}

const prevChapter = () => setChapter(Math.max(0, (Number(state.chapterIndex) || 0) - 1))
const nextChapter = () => setChapter((Number(state.chapterIndex) || 0) + 1)

const toggleSheet = () => {
  const next = !sheetOpen.value
  sheetOpen.value = next
  if (!next) {
    activePanel.value = ''
    moreSub.value = ''
  } else {
    activePanel.value = 'tune'
    moreSub.value = ''
  }
  pokeUi()
}

const closeSheet = () => {
  sheetOpen.value = false
  activePanel.value = ''
  moreSub.value = ''
}

const onSheetTouchStart = (e) => {
  sheetStartY = Number(e?.touches?.[0]?.clientY) || 0
  sheetDy = 0
}

const onSheetTouchMove = (e) => {
  const y = Number(e?.touches?.[0]?.clientY) || 0
  sheetDy = y - sheetStartY
}

const onSheetTouchEnd = () => {
  if (sheetDy < -24) {
    sheetOpen.value = true
    activePanel.value = 'tune'
    moreSub.value = ''
  }
  if (sheetDy > 24) closeSheet()
  sheetStartY = 0
  sheetDy = 0
}

const openMoreSub = (which) => {
  if (which !== '' && which !== 'blur' && which !== 'opacity' && which !== 'font' && which !== 'size' && which !== 'para') return
  moreSub.value = which ? (moreSub.value === which ? '' : which) : ''
  pokeUi()
}

const goThemeSelect = () => {
  try {
    sheetOpen.value = false
    moreSub.value = ''
    uni.navigateTo({ url: '/pages/mobile/themeSelect' })
  } catch (_) {}
}

const goNoiseSelect = () => {
  try {
    sheetOpen.value = false
    moreSub.value = ''
    uni.navigateTo({ url: '/pages/mobile/noiseSelect' })
  } catch (_) {}
}

const onWebMessage = (e) => {
  const data = (e && e.detail && e.detail.data) ? e.detail.data : []
  const msgs = Array.isArray(data) ? data : [data]
  for (const m of msgs) {
    const msg = m && typeof m === 'object' ? m : null
    if (msg && msg.type === 'openThemeSelect') goThemeSelect()
    if (msg && msg.type === 'openNoiseSelect') goNoiseSelect()
  }
}

const locateProgress = async () => {
  try { await readerRef.value?.scrollToProgress?.(state.progress) } catch (_) {}
  try { uni.showToast({ title: '已定位', icon: 'none' }) } catch (_) {}
  pokeUi()
}

const flipMode = ref(false)
const simPage = ref(false)

const toggleFlip = () => {
  flipMode.value = !flipMode.value
  try { uni.showToast({ title: flipMode.value ? '已开启上下翻页' : '已关闭上下翻页', icon: 'none' }) } catch (_) {}
  pokeUi()
}

const toggleSimPage = () => {
  simPage.value = !simPage.value
  try { uni.showToast({ title: simPage.value ? '已开启仿真翻页' : '已关闭仿真翻页', icon: 'none' }) } catch (_) {}
  pokeUi()
}

const searchText = () => {
  try { uni.showToast({ title: '全文搜索待接入', icon: 'none' }) } catch (_) {}
  pokeUi()
}
const setBlur = (v) => {
  state.blur = Math.max(0, Math.min(26, Number(v) || 0))
  queueSave()
  pokeUi()
}

const setGlassOpacity = (v) => {
  state.glassOpacity = Math.max(0, Math.min(0.15, (Number(v) || 0) / 100))
  queueSave()
  pokeUi()
}

const setNoise = async (v) => {
  state.noise = clamp01(Number(v) || 0)
  // #ifndef APP-PLUS
  await applyAudio()
  // #endif
  queueSave()
  pokeUi()
}

const setChapter = (index) => {
  state.chapterIndex = Math.max(0, Number(index) || 0)
  state.progress = 0
  queueSave()
  pokeUi()
  closePanels()
}

const setChapterAndCloseSheet = (index) => {
  setChapter(index)
  closeSheet()
}

const setProgress = (p) => {
  state.progress = clamp01(Number(p) || 0)
  queueSave()
}

// #ifndef APP-PLUS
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
// #endif

onMounted(() => {
  // #ifdef APP-PLUS
  try { refreshWebViewUrl() } catch (_) {}
  return
  // #endif
  loadState()
  pokeUi()
  // #ifndef APP-PLUS
  applyAudio().catch(() => {})
  setTimeout(() => { uiActive.value = false }, 60)
  // #endif
})

onLoad((q) => {
  try {
    const id = q && (q.bookId || q.book) ? String(q.bookId || q.book) : ''
    routeBookId.value = id
    routeChapter.value = (q && q.ch !== undefined && q.ch !== null) ? String(q.ch) : ''
    routeProg.value = (q && q.prog !== undefined && q.prog !== null) ? String(q.prog) : ''
  } catch (_) {
    routeBookId.value = ''
    routeChapter.value = ''
    routeProg.value = ''
  }
})

const refreshWebViewUrl = async () => {
  if (!webBase.value) {
    try { webBase.value = plus.io.convertLocalFileSystemURL('_www/static/reading-mobile.html') } catch (_) { webBase.value = '/static/reading-mobile.html' }
  }
  const id = String(routeBookId.value || '')
  if (!id) return
  if (readingWebUrl.value && lastSetBookId.value === id) return
  lastSetBookId.value = id
  const ch = routeChapter.value ? `&ch=${encodeURIComponent(routeChapter.value)}` : ''
  const prog = routeProg.value ? `&prog=${encodeURIComponent(routeProg.value)}` : ''
  readingWebUrl.value = `${webBase.value}?book=${encodeURIComponent(id)}${ch}${prog}`
}

onShow(() => {
  // #ifndef APP-PLUS
  try { loadState() } catch (_) {}
  applyAudio().catch(() => {})
  // #endif
  // #ifdef APP-PLUS
  try { refreshWebViewUrl() } catch (_) {}
  clearInterval(sysUiTimer)
  sysUiTimer = setInterval(() => { try { refreshSystemUi() } catch (_) {} }, 420)
  setTimeout(() => { try { refreshSystemUi() } catch (_) {} }, 40)
  // #endif
})

onHide(() => {
  // #ifdef APP-PLUS
  flushReadingState()
  clearInterval(sysUiTimer)
  sysUiTimer = 0
  restoreSystemUi()
  // #endif
})

onBackPress(() => {
  // #ifdef APP-PLUS
  flushReadingState()
  // #endif
  return false
})

onBeforeUnmount(() => {
  clearTimeout(idleHandle)
  clearTimeout(topHandle)
  clearTimeout(saveHandle)
})
</script>

<style src="./components/reading/styles.css"></style>
