<template>
  <view class="center" :style="{ paddingTop: padTop }">
    <view class="card" :style="cardStyle">
      <view class="card-inner">
        <view class="head">
          <view class="head-left">
            <text class="kicker">CH {{ chapterIndex + 1 }}</text>
            <text class="title">{{ chapterTitle }}</text>
          </view>
          <view class="head-right">
            <text class="pct">{{ Math.round(progress * 100) }}%</text>
          </view>
        </view>

        <scroll-view
          class="reader"
          scroll-y
          :scroll-top="scrollTop"
          @scroll="onScroll"
          @tap="emitTapReader"
          @touchstart="onReaderTouchStart"
          @touchmove="onReaderTouchMove"
          @touchend="onReaderTouchEnd"
          :show-scrollbar="false"
        >
          <view class="reader-inner" :class="fontClass">
            <view
              class="para"
              :style="textStyle"
            >{{ chapterText }}</view>
          </view>
        </scroll-view>

        <view class="foot">
          <button class="foot-btn" @tap="prevChapter" :disabled="chapterIndex <= 0">上一章</button>
          <view class="bar">
            <view class="bar-fill" :style="{ width: `${Math.round(progress * 100)}%` }"></view>
          </view>
          <button class="foot-btn" @tap="nextChapter">下一章</button>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed, ref, watch } from 'vue'

const props = defineProps({
  font: { type: String, default: 'sans' },
  chapterIndex: { type: Number, default: 0 },
  progress: { type: Number, default: 0 },
  fontSize: { type: Number, default: 15 },
  lineHeight: { type: Number, default: 1.8 },
  glassOpacity: { type: Number, default: 0.05 }
})

const emit = defineEmits(['setChapter', 'setProgress', 'tapReader'])

const chapters = [
  { title: '雨声是时间的纹理', text: '雨落在窗外，像把世界轻轻按下静音键。你翻到这一页，像回到一段不必解释的呼吸。把注意力放在句子之间的空隙里——那里住着真正的宁静。\n\n今天的你，不需要做得更好，只需要更清楚：想留下些什么，想放下什么。' },
  { title: '雪的白，替你整理思绪', text: '雪并不急着覆盖一切，它只是慢慢地把杂音变软。阅读是另一种冥想：眼睛走过文字，心却在更远处缓慢转身。\n\n如果你愿意，把这段文字当作一盏小灯，照亮你仍未命名的心情。' },
  { title: '你与世界之间的微光', text: '当你把注意力交给一行字，世界就会还你一片更清澈的黑。此刻无需结论，也无需把故事读完。你只要在这里，和自己相处。\n\n读到哪里都可以，重要的是你愿意停下来。' }
]

const chapterTitle = computed(() => chapters[Math.max(0, props.chapterIndex) % chapters.length].title)
const chapterText = computed(() => chapters[Math.max(0, props.chapterIndex) % chapters.length].text)

const padTop = computed(() => {
  let top = 0
  try {
    const info = uni.getSystemInfoSync ? uni.getSystemInfoSync() : null
    const safeTop = info && info.safeAreaInsets && Number(info.safeAreaInsets.top) ? Number(info.safeAreaInsets.top) : 0
    const statusTop = info && Number(info.statusBarHeight) ? Number(info.statusBarHeight) : 0
    top = Math.max(safeTop, statusTop)
  } catch (_) {}
  return `calc(${top}px + clamp(8px, 3vw, 12px) + 20px)`
})

const fontClass = computed(() => (props.font === 'hand' ? 'font-hand' : props.font === 'serif' ? 'font-serif' : 'font-sans'))
const textStyle = computed(() => ({
  fontSize: `${Math.max(12, Math.min(22, Number(props.fontSize) || 15))}px`,
  lineHeight: String(Math.max(1.4, Math.min(2.3, Number(props.lineHeight) || 1.8)))
}))

const cardStyle = computed(() => {
  const a = Math.max(0, Math.min(0.15, Number(props.glassOpacity) || 0))
  const ratio = a <= 0.0001 ? 0 : Math.max(0, Math.min(1, a / 0.15))
  const b = 0.10 * ratio
  const blur = Math.round(26 * ratio)
  const shadowA = 0.35 * ratio
  const shadow = shadowA <= 0.0001 ? 'none' : `0 18px 60px rgba(0,0,0,${shadowA})`
  return {
    background: `rgba(255,255,255,${a})`,
    borderColor: `rgba(255,255,255,${b})`,
    webkitBackdropFilter: `blur(${blur}px)`,
    backdropFilter: `blur(${blur}px)`,
    boxShadow: shadow
  }
})

const scrollTop = ref(0)
const lastScrollHeight = ref(0)
const lastClientHeight = ref(0)
const touchStartX = ref(0)
const touchStartY = ref(0)
const touchMoved = ref(false)
const touchValid = ref(false)

watch(() => props.chapterIndex, () => {
  scrollTop.value = 0
  emit('setProgress', 0)
})

watch(() => props.progress, (p) => {
  const v = Math.max(0, Math.min(1, Number(p) || 0))
  if (!v) scrollTop.value = 0
})

const onScroll = (e) => {
  const detail = e?.detail || {}
  const top = Number(detail.scrollTop) || 0
  const h = Number(detail.scrollHeight) || 0
  const ch = Number(detail.clientHeight) || 0
  lastScrollHeight.value = h
  lastClientHeight.value = ch
  const denom = Math.max(1, h - ch)
  const p = Math.max(0, Math.min(1, top / denom))
  emit('setProgress', p)
}

const onReaderTouchStart = (e) => {
  const touches = e?.touches || []
  if (touches.length !== 1) {
    touchValid.value = false
    return
  }
  const t = touches[0]
  touchValid.value = true
  touchStartX.value = Number(t?.clientX) || 0
  touchStartY.value = Number(t?.clientY) || 0
  touchMoved.value = false
}

const onReaderTouchMove = (e) => {
  if (!touchValid.value) return
  const touches = e?.touches || []
  if (touches.length !== 1) return
  const t = touches[0]
  const x = Number(t?.clientX) || 0
  const y = Number(t?.clientY) || 0
  if (Math.abs(x - touchStartX.value) > 28 || Math.abs(y - touchStartY.value) > 28) touchMoved.value = true
}

const onReaderTouchEnd = () => {
  if (touchValid.value && !touchMoved.value) emit('tapReader')
  touchValid.value = false
  touchStartX.value = 0
  touchStartY.value = 0
  touchMoved.value = false
}

const emitTapReader = () => {
  emit('tapReader')
}

const scrollToProgress = async (p) => {
  const v = Math.max(0, Math.min(1, Number(p) || 0))
  const h = Number(lastScrollHeight.value) || 0
  const ch = Number(lastClientHeight.value) || 0
  const denom = Math.max(1, h - ch)
  scrollTop.value = Math.round(v * denom)
}

defineExpose({ scrollToProgress })

const prevChapter = () => {
  const next = Math.max(0, (Number(props.chapterIndex) || 0) - 1)
  emit('setChapter', next)
}

const nextChapter = () => {
  const next = (Number(props.chapterIndex) || 0) + 1
  emit('setChapter', next)
}

</script>

<style scoped>
.center{
  display:flex;
  align-items:center;
  justify-content:center;
  padding-top:0;
  padding-bottom:calc(clamp(8px, 3vw, 12px) + 16px + env(safe-area-inset-bottom, 0px));
}
.card{
  width:min(760px, 100%);
  height:clamp(320px, 88svh, 900px);
  margin-bottom:calc(32px + env(safe-area-inset-bottom, 0px));
  border-radius:14px;
  background:rgba(255,255,255,.05);
  border:1px solid rgba(255,255,255,.10);
  -webkit-backdrop-filter: blur(26px);
  backdrop-filter: blur(26px);
  box-shadow: 0 18px 60px rgba(0,0,0,.35);
  display:flex;
}
.card-inner{
  width:100%;
  height:100%;
  padding:clamp(12px, 4vw, 20px);
  display:flex;
  flex-direction:column;
  gap:10px;
}
.head{
  display:flex;
  align-items:flex-end;
  justify-content:space-between;
  gap:12px;
}
.kicker{
  font-size:10px;
  letter-spacing:.16em;
  color:rgba(226,226,232,.55);
}
.title{
  display:block;
  font-size:18px;
  font-weight:400;
  color:rgba(226,226,232,.92);
  margin-top:6px;
}
.pct{
  font-size:11px;
  letter-spacing:.12em;
  color:rgba(226,226,232,.45);
}
.reader{
  flex:1;
  border-top:1px solid rgba(255,255,255,.08);
  border-bottom:1px solid rgba(255,255,255,.08);
}
.reader-inner{
  padding:10px 0;
}
.para{
  font-size:15px;
  line-height:1.8;
  color:rgba(226,226,232,.84);
  white-space:pre-wrap;
  touch-action: manipulation;
}
.foot{
  display:flex;
  align-items:center;
  gap:12px;
}
.foot-btn{
  padding:8px 10px;
  border-radius:9999px;
  border:1px solid rgba(255,255,255,.10);
  background:rgba(255,255,255,.02);
  color:rgba(226,226,232,.78);
  font-size:12px;
  letter-spacing:.10em;
}
.foot-btn::after{display:none}
.foot-btn:active{transform:scale(.98);background:rgba(255,255,255,.05)}
.foot-btn[disabled]{opacity:.28}
.bar{
  flex:1;
  height:2px;
  border-radius:9999px;
  background:rgba(255,255,255,.10);
  overflow:hidden;
}
.bar-fill{
  height:100%;
  background:rgba(0,219,233,.55);
}
</style>
