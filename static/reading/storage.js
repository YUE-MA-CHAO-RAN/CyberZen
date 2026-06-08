      let saveHandle = 0
      let bookSaveHandle = 0
      let lastBookWriteAt = 0
      let lastBookSig = ''
      let dirtyAt = 0
      const readingStoreGet = (k) => {
        let v = ''
        try {
          if (window.plus && plus.storage && typeof plus.storage.getItem === 'function') {
            v = String(plus.storage.getItem(k) || '')
            if (v) return v
          }
        } catch (_) {}
        try { v = String(localStorage.getItem(k) || '') } catch (_) {}
        if (v) {
          try {
            if (window.plus && plus.storage && typeof plus.storage.setItem === 'function') plus.storage.setItem(k, v)
          } catch (_) {}
          return v
        }
        return String(v || '')
      }
      const readingStoreSet = (k, v) => {
        try {
          if (window.plus && plus.storage && typeof plus.storage.setItem === 'function') plus.storage.setItem(k, v)
        } catch (_) {}
        try { localStorage.setItem(k, v) } catch (_) {}
      }

      const getRouteBookId = () => {
        let bookId = ''
        try {
          if (typeof URLSearchParams !== 'undefined') {
            const q = new URLSearchParams(location.search)
            bookId = q.get('book') || q.get('bookId') || ''
          }
        } catch (_) {}
        bookId = bookId || ''
        return String(bookId || '')
      }

      const getCurrentBookId = () => {
        try {
          const bid = String(window.__activeBookId || (window.__activeBookMeta && window.__activeBookMeta.book_id) || '')
          if (bid) return bid
        } catch (_) {}
        return getRouteBookId()
      }

      const bookKey = (bookId) => `flowspace.reading.book.${String(bookId || '')}`

      const loadBookState = (bookId) => {
        try {
          const id = String(bookId || '')
          if (!id) return
          const raw = readingStoreGet(bookKey(id))
          if (!raw) return
          const s = JSON.parse(raw)
          if (!s || typeof s !== 'object') return
          if (s.chapterIndex !== undefined) state.chapterIndex = Math.max(0, Number(s.chapterIndex) || 0)
          if (s.pageIndex !== undefined) state.pageIndex = Math.max(0, Number(s.pageIndex) || 0)
          if (s.progress !== undefined) state.progress = clamp01(s.progress)
        } catch (_) {}
      }

      const debugBookState = (bookId) => {
        try {
          const id = String(bookId || '')
          if (!id) return { bookId: id, raw: '' }
          const raw = readingStoreGet(bookKey(id))
          return { bookId: id, raw: String(raw || '') }
        } catch (_) {
          return { bookId: String(bookId || ''), raw: '' }
        }
      }

      const writeBookState = (bookId) => {
        try {
          const id = String(bookId || '')
          if (!id) return
          const out = {
            chapterIndex: Math.max(0, Number(state.chapterIndex) || 0),
            pageIndex: Math.max(0, Number(state.pageIndex) || 0),
            progress: clamp01(state.progress),
            at: Date.now(),
          }
          const sig = `${id}|${out.chapterIndex}|${out.pageIndex}|${Math.round(out.progress * 1000)}`
          if (sig === lastBookSig) return
          lastBookSig = sig
          readingStoreSet(bookKey(id), JSON.stringify(out))
          try { window.__flowBookWriteDebug = { id, out, raw: String(readingStoreGet(bookKey(id)) || '') } } catch (_) {}
          try {
            if (window.FlowBooks && typeof window.FlowBooks.saveReadingState === 'function') {
              window.FlowBooks.saveReadingState(id, out).catch(() => {})
            }
          } catch (_) {}
        } catch (_) {}
      }

      const queueBookSave = () => {
        clearTimeout(bookSaveHandle)
        const now = Date.now()
        if (now - lastBookWriteAt > 360) {
          lastBookWriteAt = now
          try { writeBookState(getCurrentBookId()) } catch (_) {}
          return
        }
        bookSaveHandle = setTimeout(() => {
          lastBookWriteAt = Date.now()
          try { writeBookState(getCurrentBookId()) } catch (_) {}
        }, 380)
      }

      const flushBookSave = () => {
        clearTimeout(bookSaveHandle)
        try { writeBookState(getCurrentBookId()) } catch (_) {}
      }

      const queueSave = () => {
        dirtyAt = Date.now()
        clearTimeout(saveHandle)
        try {
          const s = Object.assign({}, state)
          delete s.chapterIndex
          delete s.pageIndex
          delete s.progress
          readingStoreSet(STORAGE_KEY, JSON.stringify(s))
        } catch (_) {}
        saveHandle = setTimeout(() => {
          try {
            const s = Object.assign({}, state)
            delete s.chapterIndex
            delete s.pageIndex
            delete s.progress
            readingStoreSet(STORAGE_KEY, JSON.stringify(s))
          } catch (_) {}
        }, 200)
        queueBookSave()
      }

      const flushSave = () => {
        dirtyAt = 0
        clearTimeout(saveHandle)
        try {
          const s = Object.assign({}, state)
          delete s.chapterIndex
          delete s.pageIndex
          delete s.progress
          readingStoreSet(STORAGE_KEY, JSON.stringify(s))
        } catch (_) {}
        flushBookSave()
      }

      const loadState = () => {
        try {
          const keepChapterIndex = Math.max(0, Number(state.chapterIndex) || 0)
          const keepPageIndex = Math.max(0, Number(state.pageIndex) || 0)
          const keepProgress = clamp01(state.progress)
          const raw = readingStoreGet(STORAGE_KEY)
          if (!raw) return
          const s = JSON.parse(raw)
          if (s && typeof s === 'object') Object.assign(state, s)
          state.chapterIndex = keepChapterIndex
          state.pageIndex = keepPageIndex
          state.progress = keepProgress
          state.themePreset = (state.themePreset === 'girl' || state.themePreset === 'zen' || state.themePreset === 'bright') ? state.themePreset : 'bright'
          state.blur = Math.max(0, Math.min(26, Number(state.blur) || 0))
          state.glassOpacity = Math.max(0, Math.min(0.15, Number(state.glassOpacity) || 0.05))
          state.soundId = String(state.soundId || '').slice(0, 180)
          state.noise = clamp01(state.noise)
          if (state.noisePreset === 'off' || state.noisePreset === 'light' || state.noisePreset === 'mid' || state.noisePreset === 'strong') {
            const vol = clamp01(Number(state.noiseVolume) || 1)
            state.noise = clamp01(presetToNoise(state.noisePreset) * vol)
          }
          state.font = String(state.font || '')
          if (state.font === 'noto' || state.font === 'notosans' || state.font === 'notoSans') state.font = 'noto-sans'
          if (state.font === 'hansans' || state.font === 'hanSans' || state.font === 'sourcehansans') state.font = 'han-sans'
          if (state.font === 'hanserif' || state.font === 'hanSerif' || state.font === 'sourcehanserif') state.font = 'han-serif'
          if (state.font !== 'hand' && state.font !== 'serif' && state.font !== 'sans' && state.font !== 'noto-sans' && state.font !== 'han-sans' && state.font !== 'han-serif' && state.font !== 'mono') state.font = 'sans'
          state.fontSize = Math.max(12, Math.min(22, Number(state.fontSize) || 15))
          state.lineHeight = Math.max(1.4, Math.min(2.3, Number(state.lineHeight) || 1.8))
          state.flipMode = !!state.flipMode
          state.simPage = !!state.simPage
          state.hideStatusBar = !!state.hideStatusBar
          state.hideNavBar = !!state.hideNavBar
          state.keepAwake = !!state.keepAwake
        } catch (_) {}
      }

      try { window.FlowReadingStorage = { queueSave, flushSave, loadState, loadBookState, debugBookState, getDirtyAt: () => dirtyAt } } catch (_) {}
