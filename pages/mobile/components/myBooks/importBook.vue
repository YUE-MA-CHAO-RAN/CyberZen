<template>
  <view class="page">
    <view class="veil"></view>
    <view class="header" :style="{ paddingTop: headerPadTop }">
      <button class="btn" @click="goBack" aria-label="返回" type="button">
        <text class="chev">‹</text>
      </button>
      <view class="pill">
        <text class="title">导入图书</text>
      </view>
      <view style="width:42px;"></view>
    </view>

    <scroll-view class="main" scroll-y :show-scrollbar="false">
      <view class="inner">
        <view class="card">
          <view class="kicker">
            <view class="dot"></view>
            <text class="kicker-txt">Cyber Zen Import</text>
          </view>
          <text class="h1">选择 TXT 文件导入</text>
          <text class="sub">解析目录并写入本地 SQLite，完成后返回即可在书架中看到。</text>

          <view class="row">
            <button class="btn2" type="button" @click="pick" :disabled="busy">{{ picked ? '重新选择' : '选择文件' }}</button>
            <button class="btn2 btn-accent" type="button" @click="doImport" :disabled="!canImport">开始导入</button>
          </view>

          <view class="row2">
            <picker :range="encOptions" :value="encIndex" @change="onEncChange">
              <view class="sel">{{ encOptions[encIndex] }}</view>
            </picker>
            <button class="btn3" type="button" @click="preview" :disabled="!canPreview">解析预览</button>
          </view>

          <view v-if="picked" class="file">
            <text class="file-name">{{ picked.name || 'TXT' }}</text>
            <text class="file-meta">{{ Math.round((picked.size || 0) / 1024) }} KB</text>
          </view>

          <view class="status" :class="statusClass">
            <view v-if="busy" class="spin"></view>
            <text class="status-txt">{{ status }}</text>
          </view>

          <view v-if="debug" class="debug">
            <text selectable="true">{{ debug }}</text>
          </view>
        </view>
      </view>
      <view class="bottom-space"></view>
    </scroll-view>
  </view>
</template>

<script setup>
import { computed, ref } from 'vue'
import { onBackPress } from '@dcloudio/uni-app'
import { isAndroidPlus, ensureAndroidReadPermission, pickAndroidTextUri, readAndroidTextFromUri } from '../../utils/androidTextPicker.js'
import { buildIndex } from '../../utils/txtIndexer.js'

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

const isPlus = computed(() => {
  try { return !!(typeof plus !== 'undefined' && plus.sqlite && plus.io) } catch (_) {}
  return false
})

const DB_NAME = 'flowspace_reading'
const DB_PATH = '_doc/flowspace_reading.db'

const busy = ref(false)
const status = ref('')
const statusTone = ref('idle')
const debug = ref('')

const encOptions = ['编码：自动', '编码：UTF-8', '编码：GB18030', '编码：GBK']
const encIndex = ref(0)
const encKey = computed(() => ['auto', 'utf-8', 'gb18030', 'gbk'][encIndex.value] || 'auto')

const picked = ref(null)
const pickedRaw = ref(null)

const setStatus = (t, tone = 'idle') => {
  status.value = String(t || '')
  statusTone.value = String(tone || 'idle')
}

const statusClass = computed(() => {
  if (statusTone.value === 'busy') return 'is-busy'
  if (statusTone.value === 'ok') return 'is-ok'
  if (statusTone.value === 'err') return 'is-err'
  return ''
})

const canPreview = computed(() => !!picked.value && !busy.value)
const canImport = computed(() => !!picked.value && !busy.value)

const goBack = () => {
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

const fnv1a = (s) => {
  let h = 2166136261
  const str = String(s || '')
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return ('0000000' + (h >>> 0).toString(16)).slice(-8)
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

const initSchema = async () => {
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
  return true
}

const ensureDb = async () => {
  if (!isPlus.value) return false
  try { return await initSchema() } catch (_) {}
  return false
}

const readEntryAsText = (entry, encoding) => new Promise((resolve, reject) => {
  try {
    entry.file((file) => {
      const r = new FileReader()
      r.onload = () => resolve({ text: String(r.result || ''), file })
      r.onerror = (e) => reject(e)
      try { r.readAsText(file, encoding || 'utf-8') } catch (e) { reject(e) }
    }, reject)
  } catch (e) { reject(e) }
})

const scoreText = (t) => {
  const s = String(t || '')
  if (!s) return -1e9
  const bad = (s.match(/�/g) || []).length
  const cjk = (s.match(/[\u4e00-\u9fff]/g) || []).length
  const ascii = (s.match(/[A-Za-z0-9]/g) || []).length
  const len = Math.max(1, s.length)
  const cjkRatio = cjk / len
  const badRatio = bad / len
  return (cjkRatio * 2000) + (ascii / len * 200) - (badRatio * 7000) - (bad * 6)
}

const readByPathWithAuto = async (path) => {
  const entry = await new Promise((resolve, reject) => {
    try { plus.io.resolveLocalFileSystemURL(path, (e) => resolve(e), reject) } catch (e) { reject(e) }
  })
  const chosen = encKey.value
  if (chosen !== 'auto') {
    const enc = chosen
    const out = await readEntryAsText(entry, enc)
    return { encoding: enc, text: out.text, file: out.file }
  }

  const out1 = await readEntryAsText(entry, 'utf-8')
  let best = { encoding: 'utf-8', text: out1.text, file: out1.file, score: scoreText(out1.text) }
  try {
    const out2 = await readEntryAsText(entry, 'gb18030')
    const s2 = scoreText(out2.text)
    if (s2 > best.score + 80) best = { encoding: 'gb18030', text: out2.text, file: out2.file, score: s2 }
  } catch (_) {}
  try {
    const out3 = await readEntryAsText(entry, 'gbk')
    const s3 = scoreText(out3.text)
    if (s3 > best.score + 80) best = { encoding: 'gbk', text: out3.text, file: out3.file, score: s3 }
  } catch (_) {}
  return { encoding: best.encoding, text: best.text, file: best.file }
}

const readByUriWithAuto = async (uri) => {
  const chosen = encKey.value
  const readOne = async (enc) => {
    const r = await readAndroidTextFromUri(uri, enc)
    const text = String(r && r.text ? r.text : '')
    const name = String(r && r.name ? r.name : '')
    const size = Number(r && r.size ? r.size : 0)
    return { encoding: enc, text, name, size, score: scoreText(text) }
  }

  if (chosen !== 'auto') {
    const enc = chosen.toUpperCase()
    const out = await readOne(enc)
    return out
  }

  const a1 = await readOne('UTF-8')
  let best = a1
  try {
    const a2 = await readOne('GB18030')
    if (a2.score > best.score + 80) best = a2
  } catch (_) {}
  try {
    const a3 = await readOne('GBK')
    if (a3.score > best.score + 80) best = a3
  } catch (_) {}
  return best
}

const writeTxtToDoc = (bookId, text) => new Promise((resolve, reject) => {
  try {
    const fileName = `b-${String(bookId || '').slice(0, 16)}.txt`
    const rel = `_doc/books/${fileName}`
    plus.io.resolveLocalFileSystemURL('_doc/', (root) => {
      root.getDirectory('books', { create: true }, (dir) => {
        dir.getFile(fileName, { create: true }, (entry) => {
          entry.createWriter((w) => {
            let phase = 0
            w.onerror = (e) => reject(e)
            w.onwriteend = () => {
              if (phase === 0) {
                phase = 1
                try { w.write(String(text || '')) } catch (e) { reject(e) }
                return
              }
              resolve(rel)
            }
            try {
              w.seek(0)
              w.truncate(0)
            } catch (_) {
              phase = 1
              try { w.write(String(text || '')) } catch (e2) { reject(e2) }
            }
          }, reject)
        }, reject)
      }, reject)
    }, reject)
  } catch (e) { reject(e) }
})

const saveBook = async (meta, chapterRows) => {
  const t = Date.now()
  const b = meta
  await exec(`INSERT OR REPLACE INTO books(book_id,title,author,source_path,encoding,file_size,file_mtime,chapter_count,created_at,updated_at)
    VALUES(${quote(b.book_id)},${quote(b.title || '')},${quote(b.author || '')},${quote(b.source_path)},${quote(b.encoding || '')},${Number(b.file_size || 0)},${Number(b.file_mtime || 0)},${Number(chapterRows.length)},COALESCE((SELECT created_at FROM books WHERE book_id=${quote(b.book_id)}),${t}),${t})`)
  await exec(`DELETE FROM chapters WHERE book_id=${quote(b.book_id)}`)
  try {
    await exec(`BEGIN`)
    for (let i = 0; i < chapterRows.length; i++) {
      const c = chapterRows[i]
      await exec(`INSERT INTO chapters(book_id,chapter_index,level,title,title_key,start_offset,end_offset,preview,created_at)
        VALUES(${quote(b.book_id)},${i},${Number(c.level || 2)},${quote(c.title || '')},${quote(c.title_key || '')},${Number(c.start_offset || 0)},${Number(c.end_offset || 0)},${quote(c.preview || '')},${t})`)
    }
    await exec(`COMMIT`)
  } catch (e) {
    try { await exec(`ROLLBACK`) } catch (_) {}
    throw e
  }
  return true
}

const pick = async () => {
  if (!isPlus.value) { uni.showToast({ title: '仅 App 端支持导入', icon: 'none' }); return }
  if (busy.value) return
  debug.value = ''
  setStatus('', 'idle')
  picked.value = null
  pickedRaw.value = null

  try {
    busy.value = true
    setStatus('正在打开文件选择…', 'busy')

    if (isAndroidPlus()) {
      await ensureAndroidReadPermission()
      const uri = await pickAndroidTextUri()
      if (!uri) throw new Error('no path')
      const meta = await readByUriWithAuto(uri)
      const nm = meta.name ? meta.name.replace(/\.(txt|text)$/i, '') : 'TXT'
      const title = nm || 'TXT'
      const mtime = Date.now()
      picked.value = { via: 'android', uri, name: `${title}.txt`, title, size: Number(meta.size || 0), mtime, encoding: meta.encoding, text: meta.text }
      setStatus('', 'idle')
      return
    }

    const p = await new Promise((resolve, reject) => {
      try {
        if (typeof uni !== 'undefined' && typeof uni.chooseFile === 'function') {
          uni.chooseFile({
            count: 1,
            extension: ['txt'],
            success: (res) => {
              const tf = res && Array.isArray(res.tempFiles) ? res.tempFiles[0] : null
              const path = (tf && (tf.path || tf.tempFilePath)) || (res && Array.isArray(res.tempFilePaths) ? res.tempFilePaths[0] : '') || ''
              if (!path) { reject(new Error('no path')); return }
              resolve(path)
            },
            fail: () => reject(new Error('chooseFile failed'))
          })
          return
        }
      } catch (_) {}

      try {
        if (!plus.nativeUI || typeof plus.nativeUI.pickFile !== 'function') { reject(new Error('pickFile unavailable')); return }
        plus.nativeUI.pickFile((path) => {
          const p = typeof path === 'string'
            ? path
            : (path.file || path.path || (Array.isArray(path.files) ? path.files[0] : '') || '')
          if (!p) { reject(new Error('no path')); return }
          resolve(p)
        }, () => reject(new Error('chooseFile failed')), {})
      } catch (e) { reject(e) }
    })

    if (!p) throw new Error('no path')
    const rr = await readByPathWithAuto(p)
    const file = rr.file
    const isTxt = /\.txt$/i.test(String(file && file.name || '')) || /\.txt(\?.*)?$/i.test(p)
    if (!isTxt) throw new Error('not_txt')
    const title = (file && file.name ? String(file.name).replace(/\.(txt|text)$/i, '') : 'TXT') || 'TXT'
    const size = Number(file && file.size) || 0
    const mtime = Number(file && file.lastModified) || Date.now()
    picked.value = { via: 'path', path: p, name: file && file.name ? String(file.name) : `${title}.txt`, title, size, mtime, encoding: rr.encoding, text: rr.text }
    setStatus('', 'idle')
  } catch (e) {
    const msg = String((e && e.message) || '')
    const title =
      msg === 'not_txt' ? '请选择 TXT 文件' :
      msg === 'chooseFile failed' ? '未选择文件' :
      msg === 'pickFile unavailable' ? '系统不支持选取文件' :
      msg === 'perm_denied' ? '请授予存储权限' :
      msg === 'no path' ? '未选择文件' :
      '选择失败'
    uni.showToast({ title, icon: 'none' })
    setStatus(title, 'err')
  } finally {
    busy.value = false
  }
}

const onEncChange = async (e) => {
  try { encIndex.value = Number(e && e.detail && e.detail.value) || 0 } catch (_) { encIndex.value = 0 }
  if (!picked.value) return
  try {
    busy.value = true
    setStatus('正在重新解码…', 'busy')
    if (picked.value.via === 'android') {
      const meta = await readByUriWithAuto(String(picked.value.uri || ''))
      picked.value.text = meta.text
      picked.value.encoding = meta.encoding
    } else {
      const rr = await readByPathWithAuto(String(picked.value.path || ''))
      picked.value.text = rr.text
      picked.value.encoding = rr.encoding
    }
    setStatus('', 'idle')
  } catch (_) {
    setStatus('重新解码失败', 'err')
  } finally {
    busy.value = false
  }
}

const preview = async () => {
  if (!picked.value || busy.value) return
  try {
    busy.value = true
    setStatus('正在分析…', 'busy')
    const norm = buildIndex(String(picked.value.text || ''))
    const titles = []
    const chs = Array.isArray(norm && norm.chapters) ? norm.chapters : []
    for (let i = 0; i < Math.min(chs.length, 40); i++) titles.push(`${i + 1}. ${chs[i].title}`)
    const head = []
    const lines = String(norm && norm.text ? norm.text : '').split('\n')
    for (let i = 0; i < lines.length && head.length < 50; i++) {
      const s = String(lines[i] || '').trim()
      if (!s) continue
      head.push(`${i + 1}. ${s}`)
    }
    const rep = []
    rep.push(`encoding: ${String(picked.value.encoding || '')}`)
    rep.push(`text_len: ${String(norm && norm.text ? norm.text.length : 0)}`)
    rep.push(`chapters: ${String(chs.length)}`)
    rep.push('')
    rep.push('[chapters]')
    rep.push(titles.length ? titles.join('\n') : '(none)')
    rep.push('')
    rep.push('[head]')
    rep.push(head.join('\n'))
    debug.value = rep.join('\n')
    setStatus('', 'idle')
  } catch (e) {
    const msg = String((e && e.message) || '分析失败')
    setStatus(`分析失败：${msg}`, 'err')
    debug.value = msg
  } finally {
    busy.value = false
  }
}

const doImport = async () => {
  if (!picked.value || busy.value) return
  if (!isPlus.value) { uni.showToast({ title: '仅 App 端支持导入', icon: 'none' }); return }
  try {
    busy.value = true
    setStatus('正在导入…', 'busy')
    debug.value = ''

    const ok = await ensureDb()
    if (!ok) throw new Error('db_unavailable')

    const rawText = String(picked.value.text || '')
    const norm = buildIndex(rawText)
    const baseText = String(norm && norm.text ? norm.text : '')
    const chapters = Array.isArray(norm && norm.chapters) ? norm.chapters : []
    const previewLen = 1800
    const chaptersWithPreview = chapters.map((c) => {
      const s = Math.max(0, Number(c.start_offset) || 0)
      const e = Math.max(s, Number(c.end_offset) || 0)
      let pv = baseText.slice(s, Math.min(e, s + previewLen))
      pv = pv.replace(/^\s+/, '')
      pv = pv.replace(/\n{3,}/g, '\n\n')
      return Object.assign({}, c, { preview: pv })
    })

    const seed = picked.value.via === 'path'
      ? `${String(picked.value.path || '')}|${Number(picked.value.size || 0)}|${Number(picked.value.mtime || 0)}|${String(picked.value.title || '')}`
      : `${String(picked.value.title || '')}|${Number(picked.value.size || 0)}|${Number(picked.value.mtime || 0)}`
    const bookId = fnv1a(seed)
    const title = String(picked.value.title || 'TXT')
    const rel = await writeTxtToDoc(bookId, title, baseText)

    await saveBook({
      book_id: bookId,
      title,
      author: '',
      source_path: rel || '',
      encoding: 'utf-8',
      file_size: Number(picked.value.size || 0),
      file_mtime: Number(picked.value.mtime || 0)
    }, chaptersWithPreview)

    setStatus('导入成功', 'ok')
    uni.showToast({ title: '导入成功', icon: 'none' })
    setTimeout(() => { goBack() }, 220)
  } catch (e) {
    const msg = String((e && e.message) || '')
    const title =
      msg === 'db_unavailable' ? 'SQLite 不可用' :
      '导入失败'
    setStatus(title, 'err')
    debug.value = msg
    uni.showToast({ title, icon: 'none' })
  } finally {
    busy.value = false
  }
}
</script>

<style scoped>
.page{
  position:relative;
  width:100%;
  min-height:100vh;
  background:transparent;
  color:#e2e2e8;
}
.veil{
  position:fixed;
  inset:0;
  z-index:1;
  background:
    radial-gradient(900px 520px at 40% 0%, rgba(0,219,233,.10), rgba(0,219,233,0) 58%),
    radial-gradient(780px 520px at 74% 36%, rgba(226,226,232,.07), rgba(226,226,232,0) 62%),
    rgba(17,19,24,.34);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
}
.header{
  position:fixed;
  left:0;
  right:0;
  top:0;
  z-index:30;
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:12px;
  padding:10px 14px 10px;
  background:rgba(17,19,24,.28);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}
.btn{
  width:42px;
  height:42px;
  border-radius:9999px;
  border:1px solid rgba(255,255,255,.10);
  background:rgba(255,255,255,.03);
  display:flex;
  align-items:center;
  justify-content:center;
  backdrop-filter:blur(12px);
  -webkit-backdrop-filter:blur(12px);
}
.btn::after{display:none}
.chev{font-size:26px;line-height:1;color:rgba(226,226,232,.92);margin-top:-2px;}
.pill{flex:1;display:flex;align-items:center;justify-content:center;}
.title{
  text-align:center;
  font-size:14px;
  letter-spacing:.18em;
  color:rgba(226,226,232,.86);
}
.main{
  position:relative;
  z-index:5;
  height:100vh;
}
.inner{
  padding:calc(env(safe-area-inset-top, 0px) + 86px) 18px 0;
}
.card{
  width:100%;
  max-width:520px;
  margin:0 auto;
  border-radius:18px;
  background:rgba(226,226,232,.06);
  border:1px solid rgba(219,252,255,.10);
  backdrop-filter:blur(16px);
  padding:18px;
}
.kicker{
  display:flex;
  align-items:center;
  gap:10px;
  opacity:.62;
  margin-bottom:10px;
}
.kicker-txt{font-size:11px;letter-spacing:.18em;}
.dot{
  width:6px;
  height:6px;
  border-radius:999px;
  background:#00f0ff;
  box-shadow:0 0 18px rgba(0,240,255,.55);
}
.h1{
  display:block;
  font-size:14px;
  letter-spacing:.18em;
  margin:0 0 12px;
  opacity:.92;
}
.sub{
  display:block;
  font-size:12px;
  line-height:1.6;
  color:rgba(226,226,232,.55);
  margin:0 0 14px;
}
.row{
  display:flex;
  gap:10px;
  align-items:center;
  margin-top:10px;
}
.row2{
  display:flex;
  gap:10px;
  align-items:center;
  margin-top:10px;
  flex-wrap:wrap;
}
.btn2{
  flex:1;
  height:44px;
  border-radius:14px;
  border:1px solid rgba(255,255,255,.10);
  background:rgba(255,255,255,.03);
  color:#e2e2e8;
  font-size:13px;
  letter-spacing:.08em;
  display:flex;
  align-items:center;
  justify-content:center;
}
.btn2:active{transform:scale(.99);opacity:.92;}
.btn-accent{background:rgba(0,219,233,.10);border-color:rgba(0,240,255,.18);}
.sel{
  flex:1;
  min-width:0;
  height:44px;
  border-radius:14px;
  border:1px solid rgba(255,255,255,.10);
  background:rgba(255,255,255,.03);
  color:#e2e2e8;
  font-size:13px;
  letter-spacing:.08em;
  padding:0 12px;
  display:flex;
  align-items:center;
}
.btn3{
  flex:1;
  min-width:110px;
  height:44px;
  border-radius:14px;
  border:1px solid rgba(255,255,255,.10);
  background:rgba(255,255,255,.03);
  color:#e2e2e8;
  font-size:13px;
  letter-spacing:.08em;
  display:flex;
  align-items:center;
  justify-content:center;
}
.btn3:active{transform:scale(.99);opacity:.92;}
.file{
  margin-top:12px;
  display:flex;
  align-items:baseline;
  justify-content:space-between;
  gap:10px;
}
.file-name{
  font-size:12px;
  color:rgba(226,226,232,.70);
  word-break:break-all;
  flex:1;
}
.file-meta{
  font-size:11px;
  color:rgba(226,226,232,.45);
  letter-spacing:.06em;
}
.status{
  margin-top:14px;
  font-size:12px;
  letter-spacing:.06em;
  min-height:18px;
  color:rgba(226,226,232,.62);
  display:flex;
  align-items:center;
  gap:8px;
}
.status.is-err{color:rgba(255,170,170,.86);}
.status.is-ok{color:rgba(0,240,255,.86);}
.spin{
  width:12px;
  height:12px;
  border-radius:999px;
  border:2px solid rgba(226,226,232,.22);
  border-top-color:rgba(0,240,255,.72);
  animation:spin 0.8s linear infinite;
}
.status-txt{opacity:.92;}
.debug{
  margin-top:12px;
  padding:10px 12px;
  border-radius:14px;
  border:1px solid rgba(255,255,255,.08);
  background:rgba(0,0,0,.22);
  color:rgba(226,226,232,.78);
  font-size:11px;
  line-height:1.55;
  white-space:pre-wrap;
  word-break:break-word;
  max-height:54vh;
  overflow:auto;
}
.bottom-space{height:34px;}
@keyframes spin{to{transform:rotate(360deg)}}
</style>
