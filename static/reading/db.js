      const FlowDb = (() => {
        const name = 'flowspace_reading'
        const path = '_doc/flowspace_reading.db'
        let opened = false

        const hasSqlite = () => {
          try { return !!(window.plus && plus.sqlite) } catch (_) {}
          return false
        }

        const open = () => new Promise((resolve, reject) => {
          if (!hasSqlite()) { resolve(false); return }
          if (opened) { resolve(true); return }
          try {
            plus.sqlite.openDatabase({
              name,
              path,
              success: () => { opened = true; resolve(true) },
              fail: (e) => {
                const msg = (e && (e.message || e.msg)) ? String(e.message || e.msg) : ''
                const code = (e && (e.code !== undefined && e.code !== null)) ? Number(e.code) : NaN
                if (code === -1401 || code === -1402 || /already|opened|exists/i.test(msg)) {
                  opened = true
                  resolve(true)
                  return
                }
                reject(e)
              }
            })
          } catch (e) { reject(e) }
        })

        const exec = (sql) => new Promise((resolve, reject) => {
          if (!hasSqlite()) { resolve(false); return }
          try {
            plus.sqlite.executeSql({
              name,
              sql,
              success: () => resolve(true),
              fail: (e) => reject(e)
            })
          } catch (e) { reject(e) }
        })

        const select = (sql) => new Promise((resolve, reject) => {
          if (!hasSqlite()) { resolve([]); return }
          try {
            plus.sqlite.selectSql({
              name,
              sql,
              success: (res) => resolve(Array.isArray(res) ? res : []),
              fail: (e) => reject(e)
            })
          } catch (e) { reject(e) }
        })

        const quote = (v) => {
          if (v === null || v === undefined) return 'NULL'
          const s = String(v)
          return `'${s.replace(/'/g, "''")}'`
        }

        const initSchema = async () => {
          const ok = await open()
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
          await exec(`CREATE TABLE IF NOT EXISTS chapter_text_cache (
            book_id TEXT NOT NULL,
            chapter_index INTEGER NOT NULL,
            text TEXT NOT NULL,
            updated_at INTEGER,
            PRIMARY KEY(book_id, chapter_index)
          )`)
          await exec(`CREATE INDEX IF NOT EXISTS idx_chapter_text_cache_book_updated ON chapter_text_cache(book_id, updated_at)`)
          return true
        }

        return { hasSqlite, open, exec, select, quote, initSchema }
      })()
