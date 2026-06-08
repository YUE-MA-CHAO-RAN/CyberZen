      const FlowBooks = (() => {
        const nowTs = () => Date.now()
        const LAST_BOOK_KEY = 'flowspace.reading.lastBookId'
        const chapterCache = new Map()
        const chapterInflight = new Set()
        const CHAPTER_CACHE_MAX = 12
        const PERSIST_CACHE_MAX = 12
        const ENABLE_PERSIST_CACHE = false
        const waitPlusReady = (timeoutMs = 1800) => new Promise((resolve) => {
          try {
            if (window.plus) { resolve(true); return }
          } catch (_) {}
          let done = false
          const tid = setTimeout(() => {
            if (done) return
            done = true
            resolve(false)
          }, Math.max(0, Number(timeoutMs) || 0))
          try {
            document.addEventListener('plusready', () => {
              if (done) return
              done = true
              clearTimeout(tid)
              resolve(true)
            }, { once: true })
          } catch (_) {
            clearTimeout(tid)
            resolve(false)
          }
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

        const storeGet = (k) => {
          try { if (window.plus && plus.storage && typeof plus.storage.getItem === 'function') return plus.storage.getItem(k) } catch (_) {}
          try { return localStorage.getItem(k) } catch (_) {}
          return ''
        }
        const storeSet = (k, v) => {
          try { if (window.plus && plus.storage && typeof plus.storage.setItem === 'function') { plus.storage.setItem(k, v); return } } catch (_) {}
          try { localStorage.setItem(k, v) } catch (_) {}
        }
        const setLastBookId = (bookId) => { try { storeSet(LAST_BOOK_KEY, String(bookId || '')) } catch (_) {} }

        const errText = (e) => {
          try {
            if (!e) return ''
            if (typeof e === 'string') return e
            if (e instanceof Error) return String(e.message || 'Error')
            const m = (e && (e.message || e.msg)) ? String(e.message || e.msg) : ''
            return m || String(e)
          } catch (_) {
            return ''
          }
        }

        const ensureReady = async () => {
          try { await waitPlusReady(1800) } catch (_) {}
          try { return await FlowDb.initSchema() } catch (_) {}
          return false
        }

        const ensureReadyFast = async () => {
          try { await waitPlusReady(200) } catch (_) {}
          try { return await FlowDb.initSchema() } catch (_) {}
          return false
        }

        const cachePut = (k, v) => {
          try {
            if (!k) return
            if (!v) return
            chapterCache.set(k, String(v))
            while (chapterCache.size > CHAPTER_CACHE_MAX) {
              const first = chapterCache.keys().next().value
              if (!first) break
              chapterCache.delete(first)
            }
          } catch (_) {}
        }

        const readTxtFile = (filePath, encoding) => new Promise((resolve, reject) => {
          let done = false
          const tid = setTimeout(() => {
            if (done) return
            done = true
            reject(new Error(`read timeout: ${String(filePath || '')}`))
          }, 8000)
          const ok = (v) => {
            if (done) return
            done = true
            clearTimeout(tid)
            resolve(v)
          }
          const bad = (e) => {
            if (done) return
            done = true
            clearTimeout(tid)
            reject(e)
          }
          try {
            if (!window.plus || !plus.io) { bad(new Error('plus.io unavailable')); return }
            const p = String(filePath || '')
            if (/^_doc\//.test(p)) {
              const rel = p.replace(/^_doc\//, '')
              const readEntry = (entry) => {
                try {
                  entry.file((file) => {
                    const FR = (window.plus && plus.io && typeof plus.io.FileReader === 'function') ? plus.io.FileReader : FileReader
                    const r = new FR()
                    r.onload = () => ok({ text: String(r.result || ''), file })
                    r.onloadend = () => ok({ text: String(r.result || ''), file })
                    r.onerror = (e) => bad(e)
                    try { r.readAsText(file, encoding || 'utf-8') } catch (e) { bad(e) }
                  }, bad)
                } catch (e) { bad(e) }
              }
              const tries = []
              tries.push((next) => {
                if (typeof plus.io.requestFileSystem !== 'function' || plus.io.PRIVATE_DOC === undefined || plus.io.PRIVATE_DOC === null) { next(new Error('no PRIVATE_DOC')); return }
                plus.io.requestFileSystem(plus.io.PRIVATE_DOC, (fs) => {
                  try {
                    const root = fs && fs.root
                    if (!root || typeof root.getFile !== 'function') { next(new Error('doc fs unavailable')); return }
                    root.getFile(rel, { create: false }, (entry) => readEntry(entry), (e) => next(e))
                  } catch (e) { next(e) }
                }, (e) => next(e))
              })
              tries.push((next) => {
                let abs = ''
                try { abs = plus.io.convertLocalFileSystemURL(p) } catch (_) {}
                if (!abs) { next(new Error('no abs path')); return }
                plus.io.resolveLocalFileSystemURL(abs, (entry) => readEntry(entry), (e) => next(e))
              })
              tries.push((next) => {
                let abs = ''
                try { abs = plus.io.convertLocalFileSystemURL(p) } catch (_) {}
                if (!abs) { next(new Error('no abs path')); return }
                const u = /^file:\/\//i.test(abs) ? abs : `file://${abs}`
                plus.io.resolveLocalFileSystemURL(u, (entry) => readEntry(entry), (e) => next(e))
              })
              let ti = 0
              const runNext = (lastErr) => {
                if (ti >= tries.length) { bad(lastErr || new Error(`read failed: ${p}`)); return }
                try { tries[ti++]((e) => runNext(e)) } catch (e) { runNext(e) }
              }
              runNext(null)
              return
            }
            plus.io.resolveLocalFileSystemURL(p, (entry) => {
              entry.file((file) => {
                const FR = (window.plus && plus.io && typeof plus.io.FileReader === 'function') ? plus.io.FileReader : FileReader
                const r = new FR()
                r.onload = () => ok({ text: String(r.result || ''), file })
                r.onloadend = () => ok({ text: String(r.result || ''), file })
                r.onerror = (e) => bad(e)
                try { r.readAsText(file, encoding || 'utf-8') } catch (e) { bad(e) }
              }, bad)
            }, bad)
          } catch (e) { bad(e) }
        })

        const readDocRelFast = (relPath, encoding) => new Promise((resolve, reject) => {
          let done = false
          const tid = setTimeout(() => {
            if (done) return
            done = true
            reject(new Error(`read timeout: _doc/${String(relPath || '')}`))
          }, 2500)
          const ok = (v) => {
            if (done) return
            done = true
            clearTimeout(tid)
            resolve(v)
          }
          const bad = (e) => {
            if (done) return
            done = true
            clearTimeout(tid)
            reject(e)
          }
          try {
            if (!window.plus || !plus.io || typeof plus.io.requestFileSystem !== 'function') { bad(new Error('plus.io unavailable')); return }
            if (plus.io.PRIVATE_DOC === undefined || plus.io.PRIVATE_DOC === null) { bad(new Error('no PRIVATE_DOC')); return }
            const rel = String(relPath || '').replace(/^\/+/, '')
            plus.io.requestFileSystem(plus.io.PRIVATE_DOC, (fs) => {
              try {
                const root = fs && fs.root
                if (!root || typeof root.getFile !== 'function') { bad(new Error('doc fs unavailable')); return }
                root.getFile(rel, { create: false }, (entry) => {
                  entry.file((file) => {
                    const FR = (window.plus && plus.io && typeof plus.io.FileReader === 'function') ? plus.io.FileReader : FileReader
                    const r = new FR()
                    r.onload = () => ok({ text: String(r.result || ''), file })
                    r.onloadend = () => ok({ text: String(r.result || ''), file })
                    r.onerror = (e) => bad(e)
                    try { r.readAsText(file, encoding || 'utf-8') } catch (e) { bad(e) }
                  }, bad)
                }, bad)
              } catch (e) { bad(e) }
            }, bad)
          } catch (e) { bad(e) }
        })

        const chunkPathFor = (bookId, chapterIndex) => {
          const id = String(bookId || '').slice(0, 16)
          const idx = Math.max(0, Number(chapterIndex) || 0)
          return `_doc/books/chunks/b-${id}/c-${idx}.txt`
        }

        const readPersistedChapter = async (bookId, chapterIndex) => {
          try {
            if (!ENABLE_PERSIST_CACHE) return ''
            if (!window.FlowDb || typeof FlowDb.select !== 'function' || typeof FlowDb.quote !== 'function') return ''
            const q = FlowDb.quote
            const id = String(bookId || '').slice(0, 16)
            const idx = Math.max(0, Number(chapterIndex) || 0)
            if (!id) return ''
            const rows = await FlowDb.select(`SELECT text FROM chapter_text_cache WHERE book_id=${q(id)} AND chapter_index=${idx} LIMIT 1`)
            if (!rows || !rows.length) return ''
            const t = rows[0] && rows[0].text !== undefined ? String(rows[0].text || '') : ''
            return t
          } catch (_) {
            return ''
          }
        }

        const writePersistedChapter = async (bookId, chapterIndex, text) => {
          try {
            if (!ENABLE_PERSIST_CACHE) return false
            if (!window.FlowDb || typeof FlowDb.exec !== 'function' || typeof FlowDb.quote !== 'function') return false
            const id = String(bookId || '').slice(0, 16)
            const idx = Math.max(0, Number(chapterIndex) || 0)
            const t = String(text || '')
            if (!id || !t) return false
            const q = FlowDb.quote
            const ts = nowTs()
            await FlowDb.exec(`INSERT OR REPLACE INTO chapter_text_cache(book_id,chapter_index,text,updated_at) VALUES(${q(id)},${idx},${q(t)},${ts})`)
            await FlowDb.exec(`DELETE FROM chapter_text_cache WHERE book_id=${q(id)} AND chapter_index NOT IN (
              SELECT chapter_index FROM chapter_text_cache WHERE book_id=${q(id)} ORDER BY updated_at DESC LIMIT ${PERSIST_CACHE_MAX}
            )`)
            return true
          } catch (_) {
            return false
          }
        }

        const loadChapterText = async (bookId, chapterIndex, opts = {}) => {
          const wantPrefetch = opts && opts.prefetch !== false
          const wantNotify = !(opts && opts.notify === false)
          const id = String(bookId || storeGet(LAST_BOOK_KEY) || '').slice(0, 16)
          const idx = Math.max(0, Number(chapterIndex) || 0)
          if (!id) return ''
          const key = `${id}|${idx}`
          const hit = chapterCache.get(key)
          if (typeof hit === 'string' && hit) return hit
          if (chapterInflight.has(key)) return ''
          chapterInflight.add(key)
          let text = ''
          let err = ''
          try {
            const pt = await readPersistedChapter(id, idx)
            if (pt) text = FlowTxtIndexer.normNewlines(pt)
          } catch (_) {}
          try {
            if (!text) {
              const rel = `books/chunks/b-${id}/c-${idx}.txt`
              const r = await readDocRelFast(rel, 'utf-8')
              text = FlowTxtIndexer.normNewlines(r.text)
            }
          } catch (e) {
            err = errText(e) || 'read failed'
            try {
              if (!text) {
                const r2 = await readTxtFile(chunkPathFor(id, idx), 'utf-8')
                text = FlowTxtIndexer.normNewlines(r2.text)
                err = ''
              }
            } catch (_) {}
          }
          if (!text) {
            let full = ''
            let meta = null
            let chapters = null
            try {
              if (String(window.__activeBookId || '').slice(0, 16) === id && window.__activeBookMeta) meta = window.__activeBookMeta
              if (String(window.__activeBookId || '').slice(0, 16) === id && Array.isArray(window.__activeBookChapters)) chapters = window.__activeBookChapters
            } catch (_) {}
            if (!meta || !chapters) {
              const data = await loadBook(id)
              meta = data ? data.meta : null
              chapters = data ? data.chapters : null
            }
            const filePath = meta && meta.source_path ? String(meta.source_path) : ''
            let enc = meta && meta.encoding ? String(meta.encoding) : 'utf-8'
            if (/^_doc\/books\/b-/i.test(filePath)) enc = 'utf-8'
            try {
              const rr = await readTxtFile(filePath, enc)
              full = FlowTxtIndexer.normNewlines(rr.text)
            } catch (e) {
              try { window.__activeBookLoadError = errText(e) || err || 'read failed' } catch (_) {}
              chapterInflight.delete(key)
              return ''
            }
            try {
              const c = chapters && chapters[idx] ? chapters[idx] : null
              const s = Math.max(0, Number(c && c.start_offset) || 0)
              const e = Math.max(s, Number(c && c.end_offset) || 0)
              text = full.slice(s, Math.min(e, full.length))
            } catch (_) { text = '' }
            Promise.resolve().then(async () => {
              try {
                const data2 = await loadBook(id)
                if (!data2 || !data2.meta || !Array.isArray(data2.chapters) || !window.plus || !plus.io) return
                const relDir = `_doc/books/chunks/b-${id}`
                const ensureDir = () => new Promise((resolve) => {
                  try {
                    plus.io.resolveLocalFileSystemURL('_doc/', (root) => {
                      root.getDirectory('books', { create: true }, (booksDir) => {
                        booksDir.getDirectory('chunks', { create: true }, (chunksDir) => {
                          chunksDir.getDirectory(`b-${id}`, { create: true }, () => resolve(true), () => resolve(false))
                        }, () => resolve(false))
                      }, () => resolve(false))
                    }, () => resolve(false))
                  } catch (_) { resolve(false) }
                })
                const okDir = await ensureDir()
                if (!okDir) return
                const maxIdx = data2.chapters.length - 1
                const want = [idx, idx + 1, idx - 1].filter((v) => v >= 0 && v <= maxIdx)
                const seen = new Set()
                for (let wi = 0; wi < want.length; wi++) {
                  const i = want[wi]
                  if (seen.has(i)) continue
                  seen.add(i)
                  const cc = data2.chapters[i]
                  const ss = Math.max(0, Number(cc && cc.start_offset) || 0)
                  const ee = Math.max(ss, Number(cc && cc.end_offset) || 0)
                  const part = full.slice(ss, Math.min(ee, full.length))
                  await new Promise((resolve) => {
                    plus.io.resolveLocalFileSystemURL(relDir, (dir) => {
                      dir.getFile(`c-${i}.txt`, { create: true }, (entry) => {
                        entry.createWriter((w) => {
                          let phase = 0
                          w.onwriteend = () => {
                            if (phase === 0) { phase = 1; try { w.write(part) } catch (_) { resolve(false) } ; return }
                            resolve(true)
                          }
                          w.onerror = () => resolve(false)
                          try { w.seek(0); w.truncate(0) } catch (_) { phase = 1; try { w.write(part) } catch (_) { resolve(false) } }
                        }, () => resolve(false))
                      }, () => resolve(false))
                    }, () => resolve(false))
                  })
                }
              } catch (_) {}
            })
          }
          chapterInflight.delete(key)
          if (text) cachePut(key, text)
          if (text) Promise.resolve().then(() => writePersistedChapter(id, idx, text))
          if (wantNotify) {
            try {
              if (window.ReadingApp && typeof window.ReadingApp.onBookTextReady === 'function') window.ReadingApp.onBookTextReady(id)
            } catch (_) {}
          }
          if (wantPrefetch) {
            try {
              const activeId = String(window.__activeBookId || '').slice(0, 16)
              const maxIdx = (activeId === id && Array.isArray(window.__activeBookChapters)) ? (window.__activeBookChapters.length - 1) : -1
              const nextIdx = idx + 1
              const prevIdx = idx - 1
              if (maxIdx >= 0 && nextIdx <= maxIdx) setTimeout(() => loadChapterText(id, nextIdx, { prefetch: false, notify: false }).catch(() => {}), 0)
              if (maxIdx >= 0 && prevIdx >= 0) setTimeout(() => loadChapterText(id, prevIdx, { prefetch: false, notify: false }).catch(() => {}), 0)
            } catch (_) {}
          }
          return text
        }

        const getCachedChapterText = (bookId, chapterIndex) => {
          const id = String(bookId || storeGet(LAST_BOOK_KEY) || '').slice(0, 16)
          const idx = Math.max(0, Number(chapterIndex) || 0)
          if (!id) return ''
          const key = `${id}|${idx}`
          const hit = chapterCache.get(key)
          return (typeof hit === 'string') ? hit : ''
        }

        const saveBook = async (meta, chapterRows) => {
          const ok = await ensureReady()
          if (!ok) return false
          const t = nowTs()
          const q = FlowDb.quote
          const b = meta
          await FlowDb.exec(`INSERT OR REPLACE INTO books(book_id,title,author,source_path,encoding,file_size,file_mtime,chapter_count,created_at,updated_at)
            VALUES(${q(b.book_id)},${q(b.title || '')},${q(b.author || '')},${q(b.source_path)},${q(b.encoding || '')},${Number(b.file_size || 0)},${Number(b.file_mtime || 0)},${Number(chapterRows.length)},COALESCE((SELECT created_at FROM books WHERE book_id=${q(b.book_id)}),${t}),${t})`)
          await FlowDb.exec(`DELETE FROM chapters WHERE book_id=${q(b.book_id)}`)
          for (let i = 0; i < chapterRows.length; i++) {
            const c = chapterRows[i]
            await FlowDb.exec(`INSERT INTO chapters(book_id,chapter_index,level,title,title_key,start_offset,end_offset,created_at)
              VALUES(${q(b.book_id)},${i},${Number(c.level || 2)},${q(c.title || '')},${q(c.title_key || '')},${Number(c.start_offset || 0)},${Number(c.end_offset || 0)},${t})`)
          }
          return true
        }

        const loadBook = async (bookId) => {
          const ok = await ensureReady()
          if (!ok) return null
          const q = FlowDb.quote
          const books = await FlowDb.select(`SELECT * FROM books WHERE book_id=${q(bookId)} LIMIT 1`)
          if (!books.length) return null
          const meta = books[0]
          const chs = await FlowDb.select(`SELECT chapter_index,level,title,title_key,start_offset,end_offset,preview FROM chapters WHERE book_id=${q(bookId)} ORDER BY chapter_index ASC`)
          return { meta, chapters: chs }
        }

        const loadReadingState = async (bookId) => {
          try {
            let ok = await ensureReadyFast()
            if (!ok) ok = await ensureReady()
            if (!ok) return null
            const id = String(bookId || '').slice(0, 16)
            if (!id) return null
            const q = FlowDb.quote
            const rows = await FlowDb.select(`SELECT chapter_index,page_index,progress,updated_at FROM reading_state WHERE book_id=${q(id)} LIMIT 1`)
            if (!rows || !rows.length) return null
            const r = rows[0] || {}
            return {
              chapterIndex: Math.max(0, Number(r.chapter_index) || 0),
              pageIndex: Math.max(0, Number(r.page_index) || 0),
              progress: Math.max(0, Math.min(1, Number(r.progress) || 0)),
              updatedAt: Number(r.updated_at) || 0,
            }
          } catch (_) {
            return null
          }
        }

        const saveReadingState = async (bookId, s) => {
          try {
            let ok = await ensureReadyFast()
            if (!ok) ok = await ensureReady()
            if (!ok) return false
            const id = String(bookId || '').slice(0, 16)
            if (!id) return false
            const q = FlowDb.quote
            const t = nowTs()
            const ch = Math.max(0, Number(s && s.chapterIndex) || 0)
            const pg = Math.max(0, Number(s && s.pageIndex) || 0)
            const pr = Math.max(0, Math.min(1, Number(s && s.progress) || 0))
            await FlowDb.exec(`INSERT OR REPLACE INTO reading_state(book_id,chapter_index,page_index,progress,updated_at)
              VALUES(${q(id)},${ch},${pg},${pr},${t})`)
            return true
          } catch (_) {
            return false
          }
        }

        const setActive = (bookId, meta, chapters, text) => {
          window.__activeBookId = bookId || ''
          window.__activeBookMeta = meta || null
          window.__activeBookText = String(text || '')
          window.__activeBookTextLen = Number((window.__activeBookText || '').length) || 0
          window.__activeBookChapters = Array.isArray(chapters) ? chapters : []
          const next = (Array.isArray(window.__activeBookChapters) && window.__activeBookChapters.length) ? window.__activeBookChapters : []
          try {
            if (typeof window.setChapters === 'function') window.setChapters(next)
            else window.chapters = next
          } catch (_) { window.chapters = next }
          setLastBookId(bookId)
        }

        const reloadActiveText = async (bookId) => {
          const id = String(bookId || storeGet(LAST_BOOK_KEY) || '')
          if (!id) return false
          const data = await loadBook(id)
          if (!data || !data.meta) return false
          const filePath = String(data.meta.source_path || '')
          let enc = String(data.meta.encoding || 'utf-8')
          if (/^_doc\/books\/b-/i.test(filePath)) enc = 'utf-8'
          let text = ''
          let err = ''
          try {
            const r = await readTxtFile(filePath, enc)
            text = FlowTxtIndexer.normNewlines(r.text)
          } catch (e) {
            err = errText(e) || 'read failed'
          }
          try { window.__activeBookLoadError = err } catch (_) {}
          setActive(id, data.meta, data.chapters, text)
          try { if (window.ReadingApp && typeof window.ReadingApp.onBookLoaded === 'function') window.ReadingApp.onBookLoaded(id) } catch (_) {}
          return !!text
        }

        const writeTxtToDoc = (bookId, title, text) => new Promise((resolve, reject) => {
          try {
            if (!window.plus || !plus.io) { reject(new Error('plus.io unavailable')); return }
            const rel = `_doc/books/b-${String(bookId || '').slice(0, 16)}.txt`
            const fileName = `b-${String(bookId || '').slice(0, 16)}.txt`
            plus.io.resolveLocalFileSystemURL('_doc/', (root) => {
              root.getDirectory('books', { create: true }, () => {
                plus.io.resolveLocalFileSystemURL(rel, (entry) => {
                  entry.createWriter((w) => {
                    w.onwrite = () => resolve(rel)
                    w.onerror = (e) => reject(e)
                    try {
                      w.seek(0)
                      w.truncate(0)
                      w.write(String(text || ''))
                    } catch (e) { reject(e) }
                  }, reject)
                }, () => {
                  root.getFile(`books/${fileName}`, { create: true }, (entry) => {
                    entry.createWriter((w) => {
                      w.onwrite = () => resolve(entry.fullPath || rel)
                      w.onerror = (e) => reject(e)
                      try { w.write(String(text || '')) } catch (e) { reject(e) }
                    }, reject)
                  }, reject)
                })
              }, reject)
            }, reject)
          } catch (e) { reject(e) }
        })

        const importTxtFromPath = async (filePath, opts = {}) => {
          const encoding = opts.encoding || 'utf-8'
          const title = opts.title || ''
          const { text: rawText, file } = await readTxtFile(filePath, encoding)
          const norm = FlowTxtIndexer.buildIndex(rawText, { enableNumSection: false })
          const fileSize = Number(file && file.size) || 0
          const mtime = Number(file && file.lastModified) || 0
          const bookId = opts.book_id || fnv1a(`${filePath}|${fileSize}|${mtime}|${title}`)
          const meta = {
            book_id: bookId,
            title: title || (file && file.name ? String(file.name).replace(/\.(txt|text)$/i, '') : 'TXT'),
            author: opts.author || '',
            source_path: filePath,
            encoding,
            file_size: fileSize,
            file_mtime: mtime,
          }
          await saveBook(meta, norm.chapters)
          setActive(bookId, meta, norm.chapters, norm.text)
          try {
            if (window.ReadingApp && typeof window.ReadingApp.onBookLoaded === 'function') window.ReadingApp.onBookLoaded(bookId)
          } catch (_) {}
          return { book_id: bookId, meta, chapters: norm.chapters }
        }

        const importTxtFromFile = async (file, opts = {}) => {
          const f = file
          const encoding = opts.encoding || 'utf-8'
          const title = opts.title || (f && f.name ? String(f.name).replace(/\.(txt|text)$/i, '') : '')
          const rawText = await new Promise((resolve, reject) => {
            try {
              const r = new FileReader()
              r.onload = () => resolve(String(r.result || ''))
              r.onerror = (e) => reject(e)
              r.readAsText(f, encoding)
            } catch (e) { reject(e) }
          })
          const norm = FlowTxtIndexer.buildIndex(rawText, { enableNumSection: false })
          const fileSize = Number(f && f.size) || 0
          const mtime = Number(f && f.lastModified) || nowTs()
          const bookId = opts.book_id || fnv1a(`${title}|${fileSize}|${mtime}`)
          let path = ''
          if (window.plus && plus.io) {
            try { path = await writeTxtToDoc(bookId, title, norm.text) } catch (_) { path = '' }
          }
          const meta = {
            book_id: bookId,
            title: title || 'TXT',
            author: opts.author || '',
            source_path: path || '',
            encoding: path ? 'utf-8' : encoding,
            file_size: fileSize,
            file_mtime: mtime,
          }
          if (window.plus && plus.sqlite) await saveBook(meta, norm.chapters)
          setActive(bookId, meta, norm.chapters, norm.text)
          try { if (window.ReadingApp && typeof window.ReadingApp.onBookLoaded === 'function') window.ReadingApp.onBookLoaded(bookId) } catch (_) {}
          return { book_id: bookId, meta, chapters: norm.chapters }
        }

        const bootstrap = (startCb) => {
          const getQuery = () => {
            const out = {}
            try {
              const s = String(location.search || '').replace(/^\?/, '')
              if (!s) return out
              const segs = s.split('&')
              for (let i = 0; i < segs.length; i++) {
                const p = segs[i]
                if (!p) continue
                const kv = p.split('=')
                const k = decodeURIComponent(kv[0] || '').trim()
                if (!k) continue
                const v = decodeURIComponent((kv[1] || '').replace(/\+/g, ' '))
                out[k] = v
              }
            } catch (_) {}
            return out
          }
          const run = async () => {
            try {
              try { await waitPlusReady(1800) } catch (_) {}
              let bookId = ''
              try {
                if (typeof URLSearchParams !== 'undefined') {
                  const q = new URLSearchParams(location.search)
                  bookId = q.get('book') || q.get('bookId') || ''
                }
              } catch (_) {}
              if (!bookId) {
                const q2 = getQuery()
                bookId = q2.book || q2.bookId || ''
              }
              bookId = bookId || storeGet(LAST_BOOK_KEY) || ''
              if (!bookId) { try { startCb && startCb() } catch (_) {} ; return }
              const data = await loadBook(bookId)
              if (!data || !data.meta) { try { startCb && startCb() } catch (_) {} ; return }
              try { window.__activeBookLoadError = '' } catch (_) {}
              setActive(bookId, data.meta, data.chapters, '')
              try { startCb && startCb() } catch (_) {}
              try {
                const desired = Math.max(0, Number(window.__readingDesiredChapterIndex) || 0)
                Promise.resolve().then(() => loadChapterText(bookId, desired, { prefetch: true, notify: true }).catch(() => {}))
              } catch (_) {}
            } catch (_) {
              try { startCb && startCb() } catch (_) {}
            }
          }
          run()
        }

        return { ensureReady, loadBook, loadReadingState, saveReadingState, importTxtFromPath, importTxtFromFile, setActive, bootstrap, reloadActiveText, loadChapterText, getCachedChapterText }
      })()

      try { window.FlowBooks = FlowBooks } catch (_) {}
