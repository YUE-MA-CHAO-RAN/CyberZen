<template>
  <view class="mz-root">
    <MzBackground />
    <view class="mz-main">
      <view class="mz-main-inner">
        <TopBar class="topbar" @back="goBack" @import="importBook" />
        <view v-if="loading" class="hint">正在读取…</view>
        <view v-else-if="!isPlus" class="hint">仅 App 端支持导入与本地书库</view>

        <view v-if="!loading && isPlus" class="search">
          <input class="search-input" :value="query" placeholder="搜索书名…" placeholder-class="search-ph" @input="onQuery" />
          <button v-if="query" class="search-clear" type="button" @click="clearQuery">×</button>
        </view>

        <view v-if="!loading && books.length">
          <view class="top-gap"></view>
          <view v-if="query && !displayBooks.length" class="hint">未找到匹配</view>
          <view class="list">
            <view v-for="b in displayBooks" :key="b.book_id" class="cell">
              <view v-if="tagFor(b.book_id)" class="tag">{{ tagFor(b.book_id) }}</view>
              <BookCard
                :seed="b.book_id"
                :title="b.title"
                :chapterCount="b.chapter_count"
                :subtitle="subFor(b)"
                @open="openBook(b.book_id)"
                @delete="confirmDelete(b.book_id)"
              />
            </view>
          </view>
        </view>
        <EmptyState v-else-if="!loading && isPlus" />

        <view class="mz-bottom-space"></view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed, ref } from 'vue'
import { onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import MzBackground from './components/shared/MzBackground.vue'
import TopBar from './components/myBooks/TopBar.vue'
import BookCard from './components/myBooks/BookCard.vue'
import EmptyState from './components/myBooks/EmptyState.vue'
import { isAndroidPlus } from './utils/androidTextPicker.js'
const query = ref('')
const recentReadingId = ref('')
const recentImportId = ref('')

const books = ref([])
const loading = ref(false)
const schemaReady = ref(false)
const opening = ref(false)

const isPlus = computed(() => {
  try { return !!(typeof plus !== 'undefined' && plus.sqlite && plus.io) } catch (_) {}
  return false
})

const DB_NAME = 'flowspace_reading'
const DB_PATH = '_doc/flowspace_reading.db'

const onQuery = (e) => {
  try { query.value = String(e && e.detail && e.detail.value ? e.detail.value : '') } catch (_) { query.value = '' }
}
const clearQuery = () => { query.value = '' }

const displayBooks = computed(() => {
  const q = String(query.value || '').trim().toLowerCase()
  const all = Array.isArray(books.value) ? books.value : []
  if (q) {
    return all.filter(b => String((b && b.title) || '').toLowerCase().includes(q))
  }
  const out = []
  const seen = new Set()
  const pushId = (id) => {
    const bid = String(id || '')
    if (!bid || seen.has(bid)) return
    const b = all.find(x => String(x && x.book_id) === bid)
    if (!b) return
    out.push(b)
    seen.add(bid)
  }
  pushId(recentReadingId.value)
  pushId(recentImportId.value)
  for (let i = 0; i < all.length; i++) {
    const b = all[i]
    const bid = String(b && b.book_id || '')
    if (!bid || seen.has(bid)) continue
    out.push(b)
    seen.add(bid)
  }
  return out
})

const tagFor = (bookId) => {
  const q = String(query.value || '').trim()
  if (q) return ''
  const id = String(bookId || '')
  if (id && id === String(recentReadingId.value || '')) return '最近阅读'
  if (id && id === String(recentImportId.value || '')) return '最近导入'
  return ''
}

const quote = (v) => {
  if (v === null || v === undefined) return 'NULL'
  const s = String(v)
  return `'${s.replace(/'/g, "''")}'`
}

const openDb = () => new Promise((resolve) => {
  if (!isPlus.value) { resolve(false); return }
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

const exec = (sql) => new Promise((resolve, reject) => {
  if (!isPlus.value) { resolve(false); return }
  try {
    plus.sqlite.executeSql({
      name: DB_NAME,
      sql,
      success: () => resolve(true),
      fail: (e) => reject(e)
    })
  } catch (e) { reject(e) }
})

const select = (sql) => new Promise((resolve, reject) => {
  if (!isPlus.value) { resolve([]); return }
  try {
    plus.sqlite.selectSql({
      name: DB_NAME,
      sql,
      success: (res) => resolve(Array.isArray(res) ? res : []),
      fail: (e) => reject(e)
    })
  } catch (e) { reject(e) }
})

const loadRecents = async () => {
  recentReadingId.value = ''
  recentImportId.value = ''
  if (!isPlus.value) return
  try {
    await ensureDb()
    const rr = await select(`SELECT book_id FROM reading_state ORDER BY updated_at DESC LIMIT 1`)
    if (rr && rr[0] && rr[0].book_id) recentReadingId.value = String(rr[0].book_id || '')
  } catch (_) {}
  try {
    const ri = await select(`SELECT book_id FROM books ORDER BY created_at DESC LIMIT 1`)
    if (ri && ri[0] && ri[0].book_id) recentImportId.value = String(ri[0].book_id || '')
  } catch (_) {}
}

const initSchema = async () => {
  if (schemaReady.value) return true
  const ok = await openDb()
  if (!ok) return false
  await exec(`CREATE TABLE IF NOT EXISTS books (
    book_id TEXT PRIMARY KEY,
    title TEXT,
    author TEXT,
    source_path TEXT NOT NULL,
    encoding TEXT,
    file_size INTEGER,
    file_mtime INTEGER,
    chapter_count INTEGER DEFAULT 0,
    created_at INTEGER,
    updated_at INTEGER
  )`)
  await exec(`CREATE INDEX IF NOT EXISTS idx_books_updated_at ON books(updated_at)`)
  await exec(`CREATE TABLE IF NOT EXISTS chapters (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    book_id TEXT NOT NULL,
    chapter_index INTEGER NOT NULL,
    level INTEGER NOT NULL,
    title TEXT NOT NULL,
    title_key TEXT NOT NULL,
    start_offset INTEGER NOT NULL,
    end_offset INTEGER NOT NULL,
    created_at INTEGER,
    UNIQUE(book_id, chapter_index)
  )`)
  try { await exec(`ALTER TABLE chapters ADD COLUMN preview TEXT`) } catch (_) {}
  await exec(`CREATE INDEX IF NOT EXISTS idx_chapters_book ON chapters(book_id, chapter_index)`)
  await exec(`CREATE INDEX IF NOT EXISTS idx_chapters_book_level ON chapters(book_id, level)`)
  await exec(`CREATE INDEX IF NOT EXISTS idx_chapters_title_key ON chapters(book_id, title_key)`)
  await exec(`CREATE TABLE IF NOT EXISTS reading_state (
    book_id TEXT PRIMARY KEY,
    chapter_index INTEGER DEFAULT 0,
    page_index INTEGER DEFAULT 0,
    progress REAL DEFAULT 0,
    font TEXT,
    font_size REAL,
    line_height REAL,
    theme_preset TEXT,
    blur REAL,
    noise REAL,
    updated_at INTEGER
  )`)
  schemaReady.value = true
  return true
}

const ensureDb = async () => {
  if (!isPlus.value) return false
  try { return await initSchema() } catch (_) {}
  return false
}

const loadBooks = async () => {
  if (!isPlus.value) { books.value = []; return }
  loading.value = true
  try {
    await ensureDb()
    const rows = await select(`SELECT book_id,title,chapter_count,updated_at,created_at,source_path FROM books ORDER BY updated_at DESC`)
    books.value = rows.map(r => ({
      book_id: String(r.book_id || ''),
      title: String(r.title || 'TXT'),
      chapter_count: Number(r.chapter_count || 0),
      updated_at: Number(r.updated_at || 0),
      created_at: Number(r.created_at || 0),
      source_path: String(r.source_path || '')
    }))
    await loadRecents()
  } catch (_) {
    books.value = []
    recentReadingId.value = ''
    recentImportId.value = ''
  } finally {
    loading.value = false
  }
}

const refresh = async () => {
  try { await loadBooks() } catch (_) {}
}

onShow(() => {
  loadBooks().catch(() => {})
})

onPullDownRefresh(() => {
  refresh().finally(() => {
    try { uni.stopPullDownRefresh() } catch (_) {}
  })
})

const goBack = () => {
  try { uni.navigateBack() } catch (_) { uni.switchTab?.({ url: '/pages/mobile/home' }) }
}

const openBook = async (bookId) => {
  if (!bookId) return
  if (opening.value) return
  opening.value = true
  setTimeout(() => { opening.value = false }, 700)
  let ch = 0
  let prog = 0
  try {
    await ensureDb()
    const rows = await select(`SELECT chapter_index,progress FROM reading_state WHERE book_id=${quote(bookId)} LIMIT 1`)
    if (rows && rows[0]) {
      ch = Math.max(0, Number(rows[0].chapter_index) || 0)
      prog = Math.max(0, Math.min(1, Number(rows[0].progress) || 0))
    }
  } catch (_) {}
  uni.navigateTo({ url: `/pages/mobile/reading?bookId=${encodeURIComponent(bookId)}&ch=${encodeURIComponent(String(ch))}&prog=${encodeURIComponent(String(prog))}` })
}

const removeFileIfPossible = async (path) => {
  const p = String(path || '')
  if (!p) return false
  if (!isPlus.value || !plus.io) return false
  const tryRemove = (pp) => new Promise((resolve) => {
    try {
      plus.io.resolveLocalFileSystemURL(pp, (entry) => {
        try {
          if (entry && entry.isDirectory) {
            entry.removeRecursively(() => resolve(true), () => resolve(false))
            return
          }
        } catch (_) {}
        try { entry.remove(() => resolve(true), () => resolve(false)) } catch (_) { resolve(false) }
      }, () => resolve(false))
    } catch (_) { resolve(false) }
  })
  if (/^_doc\//.test(p)) return await tryRemove(p)
  if (/^\//.test(p) && !/^file:\/\//i.test(p)) {
    const ok = await tryRemove(`file://${p}`)
    if (ok) return true
  }
  return await tryRemove(p)
}

const confirmDelete = (bookId) => {
  const id = String(bookId || '')
  if (!id) return
  const b = books.value.find(x => String(x.book_id) === id)
  const title = b && b.title ? String(b.title) : '这本书'
  uni.showModal({
    title: '删除图书',
    content: `确认删除「${title}」吗？`,
    confirmText: '删除',
    cancelText: '取消',
    success: async (res) => {
      if (!res || !res.confirm) return
      try {
        await ensureDb()
        const rows = await select(`SELECT source_path FROM books WHERE book_id=${quote(id)} LIMIT 1`)
        const sp = rows && rows[0] && rows[0].source_path ? String(rows[0].source_path) : (b && b.source_path ? String(b.source_path) : '')
        try { await exec(`BEGIN`) } catch (_) {}
        try { await exec(`DELETE FROM chapter_text_cache WHERE book_id=${quote(id)}`) } catch (_) {}
        await exec(`DELETE FROM reading_state WHERE book_id=${quote(id)}`)
        await exec(`DELETE FROM chapters WHERE book_id=${quote(id)}`)
        await exec(`DELETE FROM books WHERE book_id=${quote(id)}`)
        try { await exec(`COMMIT`) } catch (_) {}
        try { await removeFileIfPossible(sp) } catch (_) {}
        try { await removeFileIfPossible(`_doc/books/chunks/b-${id.slice(0, 16)}`) } catch (_) {}
        try {
          const k = 'flowspace.reading.lastBookId'
          const last = plus.storage && typeof plus.storage.getItem === 'function' ? String(plus.storage.getItem(k) || '') : ''
          if (last && last === id) plus.storage.setItem(k, '')
        } catch (_) {}
        try {
          const k1 = `flowspace.reading.book.${id}`
          const k2 = `flowspace.reading.quick.${id}`
          if (plus.storage && typeof plus.storage.setItem === 'function') {
            plus.storage.setItem(k1, '')
            plus.storage.setItem(k2, '')
          }
        } catch (_) {}
        await loadBooks()
        uni.showToast({ title: '已删除', icon: 'none' })
      } catch (e) {
        try { await exec(`ROLLBACK`) } catch (_) {}
        uni.showToast({ title: '删除失败', icon: 'none' })
      }
    }
  })
}

const fmtDate = (ts) => {
  const t = Number(ts || 0)
  if (!t) return ''
  try {
    const d = new Date(t)
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const dd = String(d.getDate()).padStart(2, '0')
    return `${y}-${m}-${dd}`
  } catch (_) {}
  return ''
}

const subFor = (b) => {
  const cc = Math.max(0, Number(b && b.chapter_count) || 0)
  const d = fmtDate(b && b.updated_at)
  return d ? `${cc} 章 · ${d}` : `${cc} 章`
}

const saveBookFromPayload = async (p) => {
  const ok = await ensureDb()
  if (!ok) throw new Error('db_unavailable')
  const bookId = p && p.book_id ? String(p.book_id) : ''
  if (!bookId) throw new Error('empty book_id')
  const title = p && p.title ? String(p.title) : 'TXT'
  const sourcePath = p && p.source_path ? String(p.source_path) : ''
  const encoding = p && p.encoding ? String(p.encoding) : 'utf-8'
  const fileSize = Number(p && p.file_size) || 0
  const mtime = Number(p && p.file_mtime) || Date.now()
  const chapterRows = Array.isArray(p && p.chapters) ? p.chapters : []
  const t = Date.now()

  await exec(`INSERT OR REPLACE INTO books(book_id,title,author,source_path,encoding,file_size,file_mtime,chapter_count,created_at,updated_at)
    VALUES(${quote(bookId)},${quote(title)},${quote('')},${quote(sourcePath)},${quote(encoding)},${Number(fileSize)},${Number(mtime)},${Number(chapterRows.length)},COALESCE((SELECT created_at FROM books WHERE book_id=${quote(bookId)}),${t}),${t})`)
  await exec(`DELETE FROM chapters WHERE book_id=${quote(bookId)}`)
  try {
    await exec(`BEGIN`)
    for (let i = 0; i < chapterRows.length; i++) {
      const c = chapterRows[i] || {}
      await exec(`INSERT INTO chapters(book_id,chapter_index,level,title,title_key,start_offset,end_offset,preview,created_at)
        VALUES(${quote(bookId)},${i},${Number(c.level || 2)},${quote(c.title || '')},${quote(c.title_key || '')},${Number(c.start_offset || 0)},${Number(c.end_offset || 0)},${quote(c.preview || '')},${t})`)
    }
    await exec(`COMMIT`)
  } catch (e) {
    try { await exec(`ROLLBACK`) } catch (_) {}
    throw e
  }
  return true
}

const openAndroidImport = () => {
  if (!isPlus.value) return
  try {
    if (!isAndroidPlus()) return
    if (!plus.webview) { uni.showToast({ title: '系统不支持选取文件', icon: 'none' }); return }
    const IMPORT_KEY = 'flowspace.import.lastBookId'
    const IMPORT_PAYLOAD = 'flowspace.import.payload'
    const IMPORT_STATUS = 'flowspace.import.status'
    try { if (plus.storage && plus.storage.removeItem) plus.storage.removeItem(IMPORT_KEY) } catch (_) {}
    try { if (plus.storage && plus.storage.removeItem) plus.storage.removeItem(IMPORT_PAYLOAD) } catch (_) {}
    try { if (plus.storage && plus.storage.removeItem) plus.storage.removeItem(IMPORT_STATUS) } catch (_) {}

    let base = ''
    try { base = plus.io.convertLocalFileSystemURL('_www/static/reading-import.html') } catch (_) { base = '/static/reading-import.html' }
    const v = Date.now()
    const url = `${base}?v=${v}#${v}`
    const wv = plus.webview.create(url, `flow_import_${v}`, { top: '0px', bottom: '0px', background: '#111318' })
    const backHandler = () => {
      try { if (wv && wv.close) wv.close('slide-out-right', 180) } catch (_) {}
    }
    try { if (plus.key && typeof plus.key.addEventListener === 'function') plus.key.addEventListener('backbutton', backHandler, false) } catch (_) {}
    try {
      wv.addEventListener('close', async () => {
        try { if (plus.key && typeof plus.key.removeEventListener === 'function') plus.key.removeEventListener('backbutton', backHandler) } catch (_) {}
        let st = null
        try {
          const raw = plus.storage && plus.storage.getItem ? String(plus.storage.getItem(IMPORT_STATUS) || '') : ''
          if (raw) st = JSON.parse(raw)
        } catch (_) {}
        try { if (plus.storage && plus.storage.removeItem) plus.storage.removeItem(IMPORT_STATUS) } catch (_) {}

        if (st && st.ok === false) {
          const m = st && st.msg ? String(st.msg) : '导入失败'
          try { uni.showToast({ title: m ? `导入失败：${m}` : '导入失败', icon: 'none' }) } catch (_) {}
          return
        }

        try {
          const raw = plus.storage && plus.storage.getItem ? String(plus.storage.getItem(IMPORT_PAYLOAD) || '') : ''
          if (!raw) return
          const p = JSON.parse(raw)
          await saveBookFromPayload(p)
          try { await loadBooks() } catch (_) {}
          try { uni.showToast({ title: '导入成功', icon: 'none' }) } catch (_) {}
        } catch (e) {
          const msg = String((e && e.message) || '')
          try { uni.showToast({ title: msg ? `入库失败：${msg}` : '入库失败', icon: 'none' }) } catch (_) {}
        } finally {
          try { if (plus.storage && plus.storage.removeItem) plus.storage.removeItem(IMPORT_KEY) } catch (_) {}
          try { if (plus.storage && plus.storage.removeItem) plus.storage.removeItem(IMPORT_PAYLOAD) } catch (_) {}
        }
      })
    } catch (_) {}
    wv.show('slide-in-right', 180)
  } catch (e) {
    const msg = String((e && e.message) || '')
    try { uni.showToast({ title: msg ? `导入失败：${msg}` : '导入失败', icon: 'none' }) } catch (_) {}
  }
}

const importBook = () => {
  if (!isPlus.value) return
  openAndroidImport()
}
</script>

<style scoped>
.mz-root{
  width:100%;
  min-height:100vh;
  background:#111318;
  color:#e2e2e8;
  overflow:visible;
}
.mz-main{
  position:relative;
  z-index:10;
}
.mz-main-inner{
  padding:14px 14px 0;
  box-sizing:border-box;
}
.topbar{ margin-top:calc(env(safe-area-inset-top, 0px)); }
.top-gap{ height:10px; }
.search{
  display:flex;
  align-items:center;
  gap:8px;
  padding:10px 0 6px;
}
.search-input{
  flex:1;
  height:36px;
  padding:0 14px;
  border-radius:14px;
  background:rgba(255,255,255,.06);
  border:1px solid rgba(255,255,255,.10);
  color:rgba(226,226,232,.94);
  font-size:13px;
}
.search-ph{ color:rgba(226,226,232,.40); }
.search-clear{
  width:34px;
  height:34px;
  line-height:34px;
  padding:0;
  border-radius:12px;
  background:rgba(255,255,255,.06);
  border:1px solid rgba(255,255,255,.10);
  color:rgba(226,226,232,.70);
  font-size:18px;
}
.list{
  display:flex;
  flex-wrap:wrap;
  padding:6px 4px 0;
}
.cell{
  position:relative;
  width:33.333333%;
  box-sizing:border-box;
  padding:6px 4px;
}
@media (min-width: 420px){
  .cell{ width:25%; }
}
.hint{
  color:rgba(226,226,232,.55);
  font-size:12px;
  letter-spacing:.08em;
  margin-top:8px;
  margin-bottom:16px;
}
.tag{
  position:absolute;
  z-index:2;
  top:10px;
  left:10px;
  padding:4px 8px;
  border-radius:999px;
  background:rgba(17,19,24,.72);
  border:1px solid rgba(255,255,255,.10);
  color:rgba(226,226,232,.82);
  font-size:11px;
  letter-spacing:.06em;
  backdrop-filter: blur(8px);
}
.mz-bottom-space{ height:34px; }
</style>
