<template>
  <view class="mz-root">
    <MzBackground />

    <scroll-view class="mz-main" scroll-y :show-scrollbar="false">
      <view class="mz-main-inner">
        <view class="mz-hero">
          <view class="mz-hero-kicker">
            <view class="mz-hero-line"></view>
            <text class="mz-hero-label mz-hero-label-cn">每日禅意</text>
          </view>
          <view class="mz-hero-title">
            <text class="mz-hero-title-a">静心，灵魂自会</text>
            <text class="mz-hero-title-b">发声</text>
            <text class="mz-hero-title-a">。</text>
          </view>
          <view class="mz-hero-tags">
            <view class="mz-tag">
              <view class="mz-tag-ic">
                <FlowIcon name="air" :size="16" color="#e2e2e8" />
              </view>
              <text class="mz-tag-txt">轻风</text>
            </view>
            <view class="mz-tag">
              <view class="mz-tag-ic">
                <FlowIcon name="nest_eco_leaf" :size="16" color="#e2e2e8" />
              </view>
              <text class="mz-tag-txt">宁静</text>
            </view>
          </view>
        </view>

        <view class="mz-grid">
          <button class="mz-card mz-card-journal" @click="goJournal">
            <view class="mz-card-head">
              <view class="mz-card-ic">
                <FlowIcon name="edit_note" :size="40" color="#00dbe9" />
              </view>
              <text class="mz-card-meta">{{ currentTimeText }}</text>
            </view>
            <view class="mz-card-body">
              <text class="mz-card-title">日记</text>
              <text class="mz-card-desc">将内心独白刻入数字虚空。安全、私密且无尽。</text>
            </view>
            <view class="mz-card-foot">
              <text class="mz-card-ghost">日记</text>
              <view class="mz-card-rule"></view>
              <FlowIcon name="arrow_forward" :size="20" color="#e2e2e8" class="mz-card-arrow" />
            </view>
          </button>

          <button class="mz-card mz-card-reading" @click="goReading">
            <view class="mz-card-head">
              <view class="mz-card-ic">
                <FlowIcon name="menu_book" :size="40" color="#00dbe9" />
              </view>
              <view class="mz-card-dots">
                <view class="mz-dot mz-dot-on"></view>
                <view class="mz-dot"></view>
                <view class="mz-dot"></view>
              </view>
            </view>
            <view class="mz-card-body">
              <text class="mz-card-title">阅读</text>
              <text class="mz-card-desc">{{ readingDesc }}</text>
            </view>
            <view class="mz-card-foot">
              <text class="mz-card-ghost">阅读</text>
              <view class="mz-card-rule"></view>
              <FlowIcon name="arrow_forward" :size="20" color="#e2e2e8" class="mz-card-arrow" />
            </view>
          </button>
        </view>

        <view class="mz-focus mz-glass">
          <view class="mz-focus-left">
            <view class="mz-focus-badge">
              <FlowIcon name="auto_awesome" :size="20" color="#00dbe9" />
            </view>
            <view class="mz-focus-text">
              <text class="mz-focus-kicker">专注模式</text>
              <text class="mz-focus-sub">已开启 25 分钟深度专注。</text>
            </view>
          </view>
          <view class="mz-focus-right">
            <text class="mz-focus-time">24:59</text>
            <button class="mz-focus-cancel" @click="noop" aria-label="取消">
              <FlowIcon name="close" :size="18" color="#e2e2e8" />
            </button>
          </view>
        </view>

        <view class="mz-bottom-space"></view>
      </view>
    </scroll-view>

    <MzBottomNav active="home" />

    <view class="mz-fab">
      <button class="mz-fab-btn mz-glass" @click="noop">
        <text class="mz-fab-ic">＋</text>
      </button>
    </view>
  </view>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import FlowIcon from '../index/components/FlowIcon.vue'
import MzBackground from './components/shared/MzBackground.vue'
import MzBottomNav from './components/shared/MzBottomNav.vue'

const noop = () => {}
const currentTimeText = ref('')
const recentReadingTitle = ref('')
const recentRemainingChapters = ref(null)
let timeTimer = 0

const DB_NAME = 'flowspace_reading'
const DB_PATH = '_doc/flowspace_reading.db'

const isPlusDbReady = () => {
  try { return !!(typeof plus !== 'undefined' && plus.sqlite) } catch (_) {}
  return false
}

const openDb = () => new Promise((resolve) => {
  if (!isPlusDbReady()) { resolve(false); return }
  try {
    plus.sqlite.openDatabase({
      name: DB_NAME,
      path: DB_PATH,
      success: () => resolve(true),
      fail: (e) => {
        const msg = String((e && e.message) || '')
        if ((e && Number(e.code) === -1401) || /already/i.test(msg)) { resolve(true); return }
        resolve(false)
      }
    })
  } catch (_) { resolve(false) }
})

const select = (sql) => new Promise((resolve, reject) => {
  if (!isPlusDbReady()) { resolve([]); return }
  try {
    plus.sqlite.selectSql({
      name: DB_NAME,
      sql,
      success: (res) => resolve(Array.isArray(res) ? res : []),
      fail: (e) => reject(e)
    })
  } catch (e) { reject(e) }
})

const fmtNow = () => {
  const d = new Date()
  const h = d.getHours()
  const m = String(d.getMinutes()).padStart(2, '0')
  let prefix = '凌晨'
  let hh = h
  if (h >= 5 && h < 12) prefix = '上午'
  else if (h >= 12 && h < 18) prefix = '下午'
  else if (h >= 18) prefix = '晚上'
  if (h === 0) hh = 12
  else if (h > 12) hh = h - 12
  return `${prefix} ${String(hh).padStart(2, '0')}:${m}`
}

const refreshCurrentTime = () => {
  currentTimeText.value = fmtNow()
}

const loadRecentReading = async () => {
  recentReadingTitle.value = ''
  recentRemainingChapters.value = null
  if (!isPlusDbReady()) return
  try {
    const ok = await openDb()
    if (!ok) return
    const rows = await select(`SELECT b.title,b.chapter_count,rs.chapter_index
      FROM reading_state rs
      LEFT JOIN books b ON b.book_id = rs.book_id
      ORDER BY rs.updated_at DESC
      LIMIT 1`)
    const row = rows && rows[0] ? rows[0] : null
    if (!row) return
    recentReadingTitle.value = String(row.title || '')
    const chapterCount = Math.max(0, Number(row.chapter_count) || 0)
    const chapterIndex = Math.max(0, Number(row.chapter_index) || 0)
    if (chapterCount > 0) {
      const remaining = Math.max(0, chapterCount - chapterIndex - 1)
      recentRemainingChapters.value = remaining
    }
  } catch (_) {}
}

const readingDesc = computed(() => {
  const title = String(recentReadingTitle.value || '').trim()
  const remain = recentRemainingChapters.value
  if (title && remain !== null) return `继续《${title}》的旅程，剩余 ${remain} 章。`
  if (title) return `继续《${title}》的旅程。`
  return '继续在当前手稿中旅行。'
})

const goJournal = () => {
  uni.navigateTo({ url: '/pages/mobile/journal' })
}

const goReading = () => {
  uni.navigateTo({ url: '/pages/mobile/myBooks' })
}

onMounted(() => {
  try {
    const sys = uni.getSystemInfoSync()
    const w = Number(sys.windowWidth) || 0
    if (w > 820) uni.reLaunch({ url: '/pages/web/index' })
  } catch (_) {}
  refreshCurrentTime()
  loadRecentReading().catch(() => {})
  timeTimer = setInterval(refreshCurrentTime, 30000)
})

onShow(() => {
  refreshCurrentTime()
  loadRecentReading().catch(() => {})
})

onUnmounted(() => {
  if (timeTimer) clearInterval(timeTimer)
  timeTimer = 0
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
.mz-bg{
  position:fixed;
  inset:0;
  z-index:0;
}
.mz-bg-grad{
  position:absolute;
  inset:0;
  background:linear-gradient(135deg, rgba(17,19,24,.95), rgba(30,32,36,.86), rgba(17,19,24,.98));
}
.mz-bg-img{
  position:absolute;
  inset:0;
  width:100%;
  height:100%;
  opacity:.18;
  filter: blur(16px) grayscale(100%);
}

.mz-main{
  position:relative;
  z-index:10;
  height:100vh;
}
.mz-main-inner{
  padding:calc(env(safe-area-inset-top, 0px) + 96px) 20px 0;
}
.mz-hero{
  margin-bottom:96px;
}
.mz-hero-kicker{
  display:flex;
  align-items:center;
  gap:16px;
  opacity:.40;
  margin-bottom:16px;
}
.mz-hero-line{
  width:48px;
  height:1px;
  background:#dbfcff;
}
.mz-hero-label{
  font-size:11px;
  letter-spacing:.2em;
  font-weight:500;
}
.mz-hero-label-cn{
  letter-spacing:.16em;
  text-transform:none;
}
.mz-hero-title{
  font-size:44px;
  line-height:1.2;
  letter-spacing:-0.02em;
  margin-bottom:32px;
}
.mz-hero-title-a{
  opacity:.92;
}
.mz-hero-title-b{
  color:#00dbe9;
}
.mz-hero-tags{
  display:flex;
  gap:32px;
  opacity:.20;
}
.mz-tag{
  display:flex;
  align-items:center;
  gap:6px;
}
.mz-tag-ic{
  width:16px;
  height:16px;
}
.mz-tag-txt{
  font-size:12px;
  letter-spacing:.1em;
}

.mz-grid{
  display:flex;
  flex-direction:column;
  gap:24px;
}
.mz-card{
  width:100%;
  border-radius:16px;
  padding:32px;
  border:1px solid rgba(255,255,255,.10);
  background:rgba(255,255,255,.02);
  backdrop-filter: blur(40px);
  -webkit-backdrop-filter: blur(40px);
  box-shadow: 0 28px 80px rgba(0,0,0,.32);
  min-height:260px;
  text-align:left;
}
.mz-card:active{transform:scale(.995)}
.mz-card-body{
  text-align:left;
}
.mz-card:active{
  background:rgba(255,255,255,.05);
}
.mz-card:active .mz-card-rule{
  background:rgba(0,219,233,.40);
}
.mz-card:active .mz-card-arrow{
  transform:translateX(4px);
}
.mz-card:active .mz-card-ic{
  opacity:1;
}
.mz-card:active .mz-card-meta{
  opacity:.60;
}
.mz-card-head{
  display:flex;
  align-items:flex-start;
  justify-content:space-between;
  margin-bottom:48px;
}
.mz-card-ic{
  width:40px;
  height:40px;
  opacity:.4;
}
.mz-card-meta{
  font-size:12px;
  letter-spacing:.1em;
  color:rgba(226,226,232,.82);
  opacity:.82;
}
.mz-card-dots{
  display:flex;
  gap:4px;
  padding-top:6px;
}
.mz-card-title{
  display:block;
  font-size:32px;
  line-height:1.3;
  font-weight:400;
  margin-bottom:16px;
  color:#e2e2e8;
}
.mz-card-desc{
  display:block;
  font-size:15px;
  line-height:1.6;
  opacity:1;
  color:#849495;
  font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei','Helvetica Neue',Arial,sans-serif;
  font-weight:600;
  max-width:320px;
}
.mz-card-foot{
  display:flex;
  align-items:baseline;
  gap:16px;
  margin-top:32px;
}
.mz-card-ghost{
  font-size:48px;
  line-height:1.2;
  font-weight:300;
  color:rgba(226,226,232,.24);
  opacity:.24;
  user-select:none;
}
.mz-card-rule{
  flex:1;
  height:1px;
  background:rgba(59,73,75,.30);
  transition:background 400ms ease-in-out;
}
.mz-card-arrow{
  opacity:.8;
  transition:transform 300ms ease;
}
.mz-dots{
  display:flex;
  gap:4px;
  padding-top:0;
}
.mz-dot{
  width:6px;
  height:6px;
  border-radius:9999px;
  background:rgba(0,240,255,.20);
}
.mz-dot-on{
  background:#00f0ff;
}

.mz-glass{
  border:1px solid rgba(255,255,255,.10);
  background:rgba(255,255,255,.02);
  backdrop-filter: blur(40px);
  -webkit-backdrop-filter: blur(40px);
}
.mz-focus{
  margin-top:24px;
  border-radius:16px;
  padding:24px;
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:24px;
  opacity:.40;
}
.mz-focus-left{
  display:flex;
  align-items:center;
  gap:12px;
}
.mz-focus-badge{
  width:48px;
  height:48px;
  border-radius:9999px;
  border:0;
  display:flex;
  align-items:center;
  justify-content:center;
}
.mz-focus-ic{color:rgba(0,219,233,.9)}
.mz-focus-kicker{
  font-size:12px;
  letter-spacing:.2em;
  text-transform:uppercase;
  color:#00f0ff;
  margin-bottom:4px;
}
.mz-focus-sub{
  font-size:15px;
}
.mz-focus-right{
  display:flex;
  align-items:center;
  gap:14px;
}
.mz-focus-time{
  font-size:18px;
  font-weight:300;
}
.mz-focus-cancel{
  width:40px;
  height:40px;
  padding:0;
  border-radius:9999px;
  border:1px solid rgba(132,148,149,.55);
  background:rgba(255,255,255,.02);
  display:flex;
  align-items:center;
  justify-content:center;
  transition:transform 180ms ease, background 260ms ease, border-color 260ms ease;
}
.mz-focus-cancel:active{
  transform:scale(.98);
  background:rgba(255,255,255,.05);
  border-color:rgba(0,219,233,.45);
}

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
.mz-nav-sep{display:none}

.mz-fab{
  position:fixed;
  right:18px;
  bottom:calc(70px + env(safe-area-inset-bottom, 0px));
  z-index:28;
}
.mz-fab-btn{
  width:56px;
  height:56px;
  border-radius:9999px;
  display:flex;
  align-items:center;
  justify-content:center;
}
.mz-fab-ic{
  font-size:24px;
  color:rgba(0,219,233,.95);
  opacity:.9;
}
.mz-bottom-space{
  height:112px;
}
</style>
