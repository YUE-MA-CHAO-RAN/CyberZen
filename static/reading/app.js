      let uiIdleHandle = 0
      let uiTopHandle = 0
      const setUiActive = (active) => {
        uiRoot.classList.toggle('ui-active', !!active)
        uiRoot.classList.toggle('ui-idle', !active)
      }
      const revealTop = (on) => {
        uiRoot.classList.toggle('top-reveal', !!on)
      }
      const pokeUi = (opts = {}) => {
        const { showTop = false } = opts
        setUiActive(true)
        clearTimeout(uiIdleHandle)
        uiIdleHandle = setTimeout(() => setUiActive(false), 2200)
        if (showTop) {
          revealTop(true)
          clearTimeout(uiTopHandle)
          uiTopHandle = setTimeout(() => revealTop(false), 2000)
        }
      }

      const setTabOn = (which) => {
        tabDetail.classList.toggle('on', which === 'detail')
        tabCatalog.classList.toggle('on', which === 'list')
        tabMore.classList.toggle('on', which === 'tune')
      }

      const closePanels = () => {
        toolbar.classList.remove('show-tune', 'show-list', 'show-detail', 'show-search')
        toolbar.classList.remove('sub-theme', 'sub-blur', 'sub-opacity', 'sub-noise', 'sub-font', 'sub-typo')
        toolbar.classList.remove('sound-menu-on')
        toolbar.classList.remove('sound-menu-detail')
        delete toolbar.dataset.typoFocus
        setTabOn('')
        applyMoreActive()
      }

      const applyMoreActive = () => {
        actTheme.classList.toggle('on', toolbar.classList.contains('sub-theme'))
        actBlur.classList.toggle('on', toolbar.classList.contains('sub-blur'))
        if (typeof actOpacity !== 'undefined' && actOpacity) actOpacity.classList.toggle('on', toolbar.classList.contains('sub-opacity'))
        actNoise.classList.toggle('on', toolbar.classList.contains('sub-noise'))
        actFont.classList.toggle('on', toolbar.classList.contains('sub-font'))
        actSearch.classList.toggle('on', toolbar.classList.contains('show-search'))
        const isTypo = toolbar.classList.contains('sub-typo')
        const focus = toolbar.dataset.typoFocus || ''
        actSize.classList.toggle('on', isTypo && focus === 'size')
        actPara.classList.toggle('on', isTypo && focus === 'para')
        actPage.classList.toggle('on', !!state.flipMode)
        actSim.classList.toggle('on', !!state.simPage)
        if (typeof actStatusBar !== 'undefined' && actStatusBar) actStatusBar.classList.toggle('on', !!state.hideStatusBar)
        if (typeof actNavBar !== 'undefined' && actNavBar) actNavBar.classList.toggle('on', !!state.hideNavBar)
        if (typeof actAwake !== 'undefined' && actAwake) actAwake.classList.toggle('on', !!state.keepAwake)
      }

      let lastSheetOpenAt = 0
      const openSheet = () => {
        lastSheetOpenAt = Date.now()
        toolbar.classList.add('open')
        mask.classList.add('on')
      }

      const closeSheet = () => {
        toolbar.classList.remove('open')
        closePanels()
        mask.classList.remove('on')
      }

      const setPanel = (which) => {
        openSheet()
        closePanels()
        if (which === 'detail') toolbar.classList.add('show-detail')
        if (which === 'list') toolbar.classList.add('show-list')
        if (which === 'tune') toolbar.classList.add('show-tune')
        if (which === 'search') toolbar.classList.add('show-search')
        setTabOn(which === 'list' ? 'list' : (which === 'tune' || which === 'search') ? 'tune' : which === 'detail' ? 'detail' : '')
        if (which === 'list') renderChapters()
        if (which === 'search') setTimeout(() => { try { if (searchInput) searchInput.focus() } catch (_) {} }, 0)
      }

      const setSub = (which) => {
        if (which !== 'theme' && which !== 'blur' && which !== 'opacity' && which !== 'noise' && which !== 'font' && which !== 'size' && which !== 'para') return
        const cls = which === 'theme' ? 'sub-theme' : which === 'blur' ? 'sub-blur' : which === 'opacity' ? 'sub-opacity' : which === 'noise' ? 'sub-noise' : which === 'font' ? 'sub-font' : 'sub-typo'
        const focus = (which === 'size' || which === 'para') ? which : ''
        const isOn = toolbar.classList.contains(cls) && (focus ? (toolbar.dataset.typoFocus === focus) : true)
        toolbar.classList.remove('sub-theme', 'sub-blur', 'sub-opacity', 'sub-noise', 'sub-font', 'sub-typo')
        delete toolbar.dataset.typoFocus
        if (!isOn) {
          toolbar.classList.add(cls)
          if (focus) toolbar.dataset.typoFocus = focus
        }
        applyMoreActive()
      }

      const escapeHtml = (s) => String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')

      const normQ = (s) => String(s || '').trim()

      const searchState = { q: '', hits: [], active: -1, scanning: false, scanned: 0, total: 0 }
      const SEARCH_MAX = 220
      const SEARCH_PER_CHAPTER_MAX = 10
      let searchRunId = 0
      let searchDebounceHandle = 0
      let searchRenderHandle = 0
      let searchPendingLocate = null
      let pendingLocateTimer = 0
      let pendingLocateTries = 0

      const setSearchMeta = (status, pos) => {
        if (searchStatus) searchStatus.textContent = status || ' '
        if (searchPos) searchPos.textContent = pos || ' '
      }

      const fmtSnippetPart = (s) => escapeHtml(String(s || '').replace(/[\r\n\t]+/g, ' ').replace(/[ ]{2,}/g, ' '))
      const formatSnippetHtml = (h, q) => {
        const pre = fmtSnippetPart(h && h.pre)
        const hit = fmtSnippetPart(h && h.hit)
        const post = fmtSnippetPart(h && h.post)
        const left = (h && h.left) ? '…' : ''
        const right = (h && h.right) ? '…' : ''
        return `${left}${pre}<mark>${hit || escapeHtml(q)}</mark>${post}${right}`
      }

      const queueRenderSearch = () => {
        if (searchRenderHandle) return
        searchRenderHandle = requestAnimationFrame(() => {
          searchRenderHandle = 0
          renderSearchResults()
        })
      }

      const renderSearchResults = () => {
        if (!searchResults) return
        const q = searchState.q
        const hits = searchState.hits
        searchResults.innerHTML = ''
        for (let i = 0; i < hits.length; i++) {
          const h = hits[i]
          const title = (typeof getChapterTitle === 'function') ? getChapterTitle(h.chapterIndex) : ''
          const b = document.createElement('button')
          b.type = 'button'
          b.className = 'item search-item' + (i === searchState.active ? ' on' : '')
          b.dataset.hit = String(i)
          b.innerHTML = `<div class="search-top"><span class="t">${escapeHtml(title || `CH ${h.chapterIndex + 1}`)}</span></div><div class="search-snippet">${formatSnippetHtml(h, q)}</div>`
          searchResults.appendChild(b)
        }
        const has = hits.length > 0
        if (searchPrev) searchPrev.disabled = !has
        if (searchNext) searchNext.disabled = !has
        const pos = has ? `${Math.max(0, searchState.active) + 1}/${hits.length}` : '0/0'
        setSearchMeta(searchState.scanning ? `搜索中… ${searchState.scanned}/${searchState.total}` : (q ? `已找到 ${hits.length} 处` : ' '), pos)
      }

      const ensureChapterTextForSearch = async (bookId, chapterIndex, runId) => {
        const bid = String(bookId || '').slice(0, 16)
        if (!bid) return ''
        for (let tryN = 0; tryN < 3; tryN++) {
          if (runId !== searchRunId) return ''
          let cached = ''
          try {
            cached = (window.FlowBooks && typeof window.FlowBooks.getCachedChapterText === 'function')
              ? String(window.FlowBooks.getCachedChapterText(bid, chapterIndex) || '')
              : ''
          } catch (_) { cached = '' }
          if (cached) return cached
          try {
            if (window.FlowBooks && typeof window.FlowBooks.loadChapterText === 'function') {
              const t = await window.FlowBooks.loadChapterText(bid, chapterIndex, { prefetch: false, notify: false })
              if (t) return String(t || '')
            }
          } catch (_) {}
          await new Promise((r) => setTimeout(r, 60))
        }
        return ''
      }

      const activateHit = (idx) => {
        const n = searchState.hits.length
        if (!n) { searchState.active = -1; queueRenderSearch(); return }
        const nextIdx = ((Number(idx) || 0) % n + n) % n
        searchState.active = nextIdx
        queueRenderSearch()
      }

      const tryApplyPendingLocate = () => {
        const p = searchPendingLocate
        if (!p) return
        if (Number(state.chapterIndex) !== Number(p.chapterIndex)) return
        if (state.simPage) {
          try {
            const pages = getPagesForChapter(state.chapterIndex)
            const denom = Math.max(1, pages.length - 1)
            state.pageIndex = Math.max(0, Math.min(denom, Math.round(clamp01(p.progress) * denom)))
            para.textContent = pages[state.pageIndex] || ''
            reader.scrollTop = 0
            applyProgress()
            queueSave()
            queueSaveReadingState()
            searchPendingLocate = null
            return
          } catch (_) {}
        }
        try {
          state.progress = clamp01(p.progress)
          applyProgress()
          const denom = Math.max(1, (reader.scrollHeight || 0) - (reader.clientHeight || 0))
          reader.scrollTop = Math.round(clamp01(state.progress) * denom)
          queueSave()
          queueSaveReadingState()
          searchPendingLocate = null
        } catch (_) {}
      }

      const schedulePendingLocate = () => {
        clearTimeout(pendingLocateTimer)
        pendingLocateTries = 0
        const tick = () => {
          pendingLocateTimer = 0
          pendingLocateTries++
          try { tryApplyPendingLocate() } catch (_) {}
          if (!searchPendingLocate) return
          if (pendingLocateTries >= 7) return
          pendingLocateTimer = setTimeout(tick, 160)
        }
        pendingLocateTimer = setTimeout(tick, 0)
      }

      const jumpToHit = async (idx) => {
        const h = searchState.hits[idx]
        if (!h) return
        const p = clamp01((Number(h.offset) || 0) / Math.max(1, Number(h.len) || 1))
        searchPendingLocate = { chapterIndex: h.chapterIndex, progress: p }
        activateHit(idx)
        applyChapter(h.chapterIndex, { keepProgress: true })
        schedulePendingLocate()
      }

      const startSearch = async (rawQ) => {
        const q = normQ(rawQ !== undefined ? rawQ : (searchInput ? searchInput.value : ''))
        if (!q) {
          searchRunId++
          searchState.q = ''
          searchState.hits = []
          searchState.active = -1
          searchState.scanning = false
          searchState.scanned = 0
          searchState.total = 0
          setSearchMeta(' ', '0/0')
          if (searchResults) searchResults.innerHTML = ''
          if (searchPrev) searchPrev.disabled = true
          if (searchNext) searchNext.disabled = true
          return
        }
        const runId = ++searchRunId
        searchState.q = q
        searchState.hits = []
        searchState.active = -1
        searchState.scanning = true
        const bid = String(window.__activeBookId || (window.__activeBookMeta && window.__activeBookMeta.book_id) || '')
        const total = (typeof chapterCount === 'function') ? chapterCount() : (Array.isArray(chapters) ? chapters.length : 0)
        searchState.scanned = 0
        searchState.total = total
        setSearchMeta(`搜索中… 0/${total}`, '0/0')
        if (searchPrev) searchPrev.disabled = true
        if (searchNext) searchNext.disabled = true
        if (searchResults) searchResults.innerHTML = ''

        for (let ci = 0; ci < total; ci++) {
          if (runId !== searchRunId) return
          const text = await ensureChapterTextForSearch(bid, ci, runId)
          if (runId !== searchRunId) return
          if (text) {
            let from = 0
            let inChapter = 0
            while (true) {
              const at = text.indexOf(q, from)
              if (at < 0) break
              const start = Math.max(0, at - 22)
              const end = Math.min(text.length, at + q.length + 42)
              searchState.hits.push({
                chapterIndex: ci,
                offset: at,
                len: text.length,
                pre: text.slice(start, at),
                hit: text.slice(at, at + q.length),
                post: text.slice(at + q.length, end),
                left: start > 0,
                right: end < text.length,
              })
              inChapter++
              from = at + Math.max(1, q.length)
              if (searchState.hits.length >= SEARCH_MAX) break
              if (inChapter >= SEARCH_PER_CHAPTER_MAX) break
            }
          }
          searchState.scanned = ci + 1
          if (ci % 2 === 0) queueRenderSearch()
          if (searchState.hits.length >= SEARCH_MAX) break
          if (ci % 3 === 0) await new Promise((r) => setTimeout(r, 0))
        }
        if (runId !== searchRunId) return
        searchState.scanning = false
        if (searchState.hits.length) activateHit(0)
        else queueRenderSearch()
      }

      const soundBack = document.getElementById('sound-back')
      const soundCurrent = document.getElementById('sound-current')
      const soundMenu = document.getElementById('sound-menu')
      const soundTitle = soundMenu ? soundMenu.querySelector('.sound-menu-title') : null
      const soundList = document.getElementById('sound-list')
      const soundStop = document.getElementById('sound-stop')
      const soundClose = document.getElementById('sound-close')
      let soundEl = null
      let soundCtx = null
      let soundGain = null
      let soundSource = null
      let soundMerger = null
      let soundSplitter = null

      const soundIdToLabel = (soundId) => {
        const s = String(soundId || '')
        if (!s) return ''
        const parts = s.split('/')
        const cat = parts.length > 1 ? parts[0] : ''
        return cat ? `${catLabel(cat)} · ${soundIdToTitle(s)}` : soundIdToTitle(s)
      }

      const soundIdToTitle = (soundId) => {
        const s = String(soundId || '')
        if (!s) return ''
        const parts = s.split('/')
        const file = parts[parts.length - 1] || s
        const noExt = file.replace(/\.[^/.]+$/, '')
        const ZH = {
          'heavy-rain': '大雨',
          'light-rain': '小雨',
          'rain-on-car-roof': '车顶雨声',
          'rain-on-leaves': '树叶雨声',
          'rain-on-tent': '帐篷雨声',
          'rain-on-umbrella': '雨伞雨声',
          'rain-on-window': '窗边雨声',
          thunder: '雷声',
          campfire: '篝火',
          droplets: '水滴',
          'howling-wind': '呼啸风',
          jungle: '雨林',
          river: '溪流',
          'walk-in-snow': '踏雪',
          'walk-on-gravel': '碎石路',
          'walk-on-leaves': '落叶路',
          waterfall: '瀑布',
          waves: '海浪',
          'wind-in-trees': '林间风',
          wind: '风声',
          airport: '机场',
          cafe: '咖啡馆',
          carousel: '旋转木马',
          church: '教堂',
          'construction-site': '工地',
          'crowded-bar': '酒吧人声',
          laboratory: '实验室',
          'laundry-room': '洗衣房',
          library: '图书馆',
          'night-village': '夜晚村庄',
          office: '办公室',
          restaurant: '餐厅',
          'subway-station': '地铁站',
          supermarket: '超市',
          temple: '寺庙',
          underwater: '水下',
          'boiling-water': '沸水',
          bubbles: '气泡',
          'ceiling-fan': '吊扇',
          clock: '时钟',
          dryer: '烘干机',
          keyboard: '键盘',
          'morse-code': '摩斯电码',
          paper: '纸张',
          'singing-bowl': '颂钵',
          'slide-projector': '幻灯机',
          'tuning-radio': '调频电台',
          typewriter: '打字机',
          'vinyl-effect': '黑胶噪声',
          'washing-machine': '洗衣机',
          'wind-chimes': '风铃',
          'windshield-wipers': '雨刮器',
          airplane: '飞机',
          'inside-a-train': '列车车厢',
          'rowing-boat': '划船',
          sailboat: '帆船',
          submarine: '潜艇',
          train: '火车',
          'ambulance-siren': '救护车警笛',
          'busy-street': '繁忙街道',
          crowd: '人群',
          fireworks: '烟花',
          highway: '高速公路',
          road: '道路',
          traffic: '交通噪声',
          beehive: '蜂巢',
          birds: '鸟鸣',
          'cat-purring': '猫呼噜',
          chickens: '鸡群',
          cows: '牛叫',
          crickets: '蟋蟀',
          crows: '乌鸦',
          'dog-barking': '狗叫',
          frog: '青蛙',
          'horse-gallop': '马蹄',
          owl: '猫头鹰',
          seagulls: '海鸥',
          sheep: '羊叫',
          whale: '鲸鸣',
          wolf: '狼嚎',
          woodpecker: '啄木鸟',
          'brown-noise': '棕噪',
          'pink-noise': '粉噪',
          'white-noise': '白噪',
          'binaural-alpha': '双耳 Alpha',
          'binaural-beta': '双耳 Beta',
          'binaural-delta': '双耳 Delta',
          'binaural-gamma': '双耳 Gamma',
          'binaural-theta': '双耳 Theta',
        }
        if (ZH[noExt]) return ZH[noExt]
        return noExt.replace(/[-_]+/g, ' ')
      }

      const catLabel = (cat) => {
        const k = String(cat || '')
        if (k === 'rain') return '雨声'
        if (k === 'nature') return '自然'
        if (k === 'places') return '场景'
        if (k === 'things') return '物件'
        if (k === 'transport') return '交通'
        if (k === 'urban') return '城市'
        if (k === 'animals') return '动物'
        if (k === 'noise') return '噪声'
        if (k === 'binaural') return '双耳'
        return k
      }

      const catColor = (cat) => {
        const k = String(cat || '')
        if (k === 'rain') return '#3b82f6'
        if (k === 'nature') return '#22c55e'
        if (k === 'places') return '#f59e0b'
        if (k === 'things') return '#a855f7'
        if (k === 'transport') return '#06b6d4'
        if (k === 'urban') return '#f97316'
        if (k === 'animals') return '#fb7185'
        if (k === 'noise') return '#94a3b8'
        if (k === 'binaural') return '#8b5cf6'
        return '#00dbe9'
      }

      const encodePath = (p) => String(p || '').split('/').map((seg) => encodeURIComponent(seg)).join('/')
      const resolveSoundSrc = (soundId) => {
        const sid = String(soundId || '')
        if (!sid) return ''
        return `./sounds/${encodePath(sid)}`
      }

      const ensureSoundEl = () => {
        if (soundEl) return
        soundEl = new Audio()
        soundEl.loop = true
        soundEl.preload = 'auto'
        try { soundEl.crossOrigin = 'anonymous' } catch (_) {}
      }

      const ensureSoundGraph = () => {
        if (soundCtx) return
        const Ctx = window.AudioContext || window.webkitAudioContext
        if (!Ctx) return
        try {
          soundCtx = new Ctx()
          soundGain = soundCtx.createGain()
          soundGain.gain.value = 0
          ensureSoundEl()
          soundSource = soundCtx.createMediaElementSource(soundEl)
          soundSplitter = soundCtx.createChannelSplitter(2)
          soundMerger = soundCtx.createChannelMerger(1)
          soundSource.connect(soundSplitter)
          try {
            soundSplitter.connect(soundMerger, 0, 0)
            soundSplitter.connect(soundMerger, 1, 0)
          } catch (_) {
            try { soundSource.disconnect() } catch (_) {}
            try { soundSource.connect(soundGain) } catch (_) {}
            try { soundGain.connect(soundCtx.destination) } catch (_) {}
            return
          }
          soundMerger.connect(soundGain)
          soundGain.connect(soundCtx.destination)
        } catch (_) {
          soundCtx = null
          soundGain = null
          soundSource = null
          soundMerger = null
          soundSplitter = null
        }
      }

      const setSoundVol = (vol) => {
        const v = clamp01(vol)
        if (soundCtx && soundGain) {
          try { soundGain.gain.setTargetAtTime(v, soundCtx.currentTime, 0.05) } catch (_) {}
          return
        }
        if (soundEl) {
          try { soundEl.volume = v } catch (_) {}
        }
      }

      const stopSound = () => {
        try { setSoundVol(0) } catch (_) {}
        if (!soundEl) return
        try { soundEl.pause() } catch (_) {}
        try { soundEl.currentTime = 0 } catch (_) {}
      }

      const applyAudio = (opts = {}) => {
        const fromUser = !!(opts && opts.fromUser)
        const sid = String(state.soundId || '')
        const vol = clamp01(state.noise)
        if (!sid || vol <= 0.0001) {
          stopSound()
          return
        }

        ensureSoundEl()
        ensureSoundGraph()
        setSoundVol(vol)

        const src = resolveSoundSrc(sid)
        if (src && soundEl.dataset.sid !== sid) {
          soundEl.dataset.sid = sid
          try { soundEl.src = src } catch (_) {}
        }

        Promise.resolve().then(async () => {
          try { if (soundCtx && soundCtx.state === 'suspended') await soundCtx.resume() } catch (_) {}
          try { await soundEl.play() } catch (err) {
            if (fromUser) {
              try {
                const msg = `播放失败：${soundIdToLabel(sid)}`
                ;(window.plus && plus.nativeUI && plus.nativeUI.toast) ? plus.nativeUI.toast(msg) : void 0
              } catch (_) {}
            }
          }
        })
      }

      let soundView = 'cats'
      let soundActiveCat = ''
      const getSoundManifest = () => {
        const m = (window.FlowSoundsManifest && typeof window.FlowSoundsManifest === 'object') ? window.FlowSoundsManifest : null
        return m && typeof m === 'object' ? m : null
      }

      const setSoundView = (view, cat = '') => {
        soundView = view === 'items' ? 'items' : 'cats'
        soundActiveCat = soundView === 'items' ? String(cat || '') : ''
        try { if (toolbar) toolbar.classList.toggle('sound-menu-detail', soundView === 'items') } catch (_) {}
      }

      const syncSoundUi = () => {
        if (soundCurrent) {
          const sid = String(state.soundId || '')
          soundCurrent.textContent = sid ? soundIdToLabel(sid) : '关闭'
        }
        if (!soundList) return
        const sid = String(state.soundId || '')
        const btns = soundList.querySelectorAll('button[data-sid]')
        for (let i = 0; i < btns.length; i++) {
          const b = btns[i]
          b.classList.toggle('on', String(b.dataset.sid || '') === sid)
        }
        const activeCat = sid ? String(sid.split('/')[0] || '') : ''
        const cats = soundList.querySelectorAll('button[data-cat]')
        for (let j = 0; j < cats.length; j++) {
          const c = cats[j]
          c.classList.toggle('on', soundView === 'cats' && String(c.dataset.cat || '') === activeCat && !!activeCat)
        }
      }

      const closeSoundMenu = () => {
        if (!toolbar) return
        toolbar.classList.remove('sound-menu-on')
        toolbar.classList.remove('sound-menu-detail')
        try { if (soundMenu) soundMenu.setAttribute('aria-hidden', 'true') } catch (_) {}
      }

      const openSoundMenu = () => {
        if (!toolbar) return
        toolbar.classList.add('sound-menu-on')
        try { if (soundMenu) soundMenu.setAttribute('aria-hidden', 'false') } catch (_) {}
        try { renderSoundCats() } catch (_) {}
      }

      const toggleSoundMenu = () => {
        if (!toolbar) return
        const on = !toolbar.classList.contains('sound-menu-on')
        toolbar.classList.toggle('sound-menu-on', on)
        try { if (soundMenu) soundMenu.setAttribute('aria-hidden', on ? 'false' : 'true') } catch (_) {}
        if (on) { try { renderSoundCats() } catch (_) {} }
      }

      const renderSoundCats = () => {
        if (!soundList) return
        const manifest = getSoundManifest()
        if (!manifest) return
        setSoundView('cats', '')
        try { if (soundTitle) soundTitle.textContent = '选择分类' } catch (_) {}
        try { if (soundBack) soundBack.disabled = true } catch (_) {}
        soundList.innerHTML = ''

        const grid = document.createElement('div')
        grid.className = 'sound-cats-grid'

        const offBtn = document.createElement('button')
        offBtn.type = 'button'
        offBtn.className = 'sound-catcard'
        offBtn.dataset.sid = ''
        offBtn.style.setProperty('--cat-color', '#94a3b8')
        offBtn.innerHTML = `<span class="sound-cover" aria-hidden="true"></span><span class="sound-name">关闭</span><span class="sound-sub">不播放</span>`
        grid.appendChild(offBtn)

        const cats = Object.keys(manifest).sort()
        for (let i = 0; i < cats.length; i++) {
          const cat = cats[i]
          const arr = Array.isArray(manifest[cat]) ? manifest[cat] : []
          if (!arr.length) continue
          const c = document.createElement('button')
          c.type = 'button'
          c.className = 'sound-catcard'
          c.dataset.cat = cat
          c.style.setProperty('--cat-color', catColor(cat))
          c.innerHTML = `<span class="sound-cover" aria-hidden="true"></span><span class="sound-name">${catLabel(cat)}</span><span class="sound-sub">${arr.length} 首</span>`
          grid.appendChild(c)
        }
        soundList.appendChild(grid)
        syncSoundUi()
      }

      const renderSoundItems = (cat) => {
        if (!soundList) return
        const manifest = getSoundManifest()
        if (!manifest) return
        const key = String(cat || '')
        const arr = Array.isArray(manifest[key]) ? manifest[key] : []
        setSoundView('items', key)
        try { if (soundTitle) soundTitle.textContent = catLabel(key) } catch (_) {}
        try { if (soundBack) soundBack.disabled = false } catch (_) {}
        soundList.innerHTML = ''

        const grid = document.createElement('div')
        grid.className = 'sound-grid'

        const offBtn = document.createElement('button')
        offBtn.type = 'button'
        offBtn.className = 'sound-item'
        offBtn.dataset.sid = ''
        offBtn.style.setProperty('--cat-color', '#94a3b8')
        offBtn.innerHTML = `<span class="sound-cover" aria-hidden="true"></span><span class="sound-name">关闭</span><span class="sound-meta">不播放</span>`
        grid.appendChild(offBtn)

        for (let i = 0; i < arr.length; i++) {
          const file = String(arr[i] || '')
          if (!file) continue
          const sid = `${key}/${file}`
          const b = document.createElement('button')
          b.type = 'button'
          b.className = 'sound-item'
          b.dataset.sid = sid
          b.style.setProperty('--cat-color', catColor(key))
          b.innerHTML = `<span class="sound-cover" aria-hidden="true"></span><span class="sound-name">${soundIdToTitle(sid)}</span><span class="sound-meta">${catLabel(key)}</span>`
          grid.appendChild(b)
        }
        soundList.appendChild(grid)
        syncSoundUi()
      }

      const buildSoundMenu = () => { try { renderSoundCats() } catch (_) {} }

      const applyFont = () => {
        para.classList.remove('font-hand', 'font-serif', 'font-sans', 'font-noto-sans', 'font-han-sans', 'font-han-serif', 'font-mono')
        para.classList.add(`font-${state.font}`)
        try {
          if (typeof paraNext !== 'undefined' && paraNext) {
            paraNext.classList.remove('font-hand', 'font-serif', 'font-sans', 'font-noto-sans', 'font-han-sans', 'font-han-serif', 'font-mono')
            paraNext.classList.add(`font-${state.font}`)
          }
        } catch (_) {}
        try {
          for (let i = 0; i < fxTexts.length; i++) {
            const el = fxTexts[i]
            if (!el) continue
            el.classList.remove('font-hand', 'font-serif', 'font-sans', 'font-noto-sans', 'font-han-sans', 'font-han-serif', 'font-mono')
            el.classList.add(`font-${state.font}`)
          }
        } catch (_) {}
        btnFontHand.classList.toggle('active', state.font === 'hand')
        btnFontSerif.classList.toggle('active', state.font === 'serif')
        btnFontSans.classList.toggle('active', state.font === 'sans')
        btnFontNotoSans.classList.toggle('active', state.font === 'noto-sans')
        btnFontHanSans.classList.toggle('active', state.font === 'han-sans')
        btnFontHanSerif.classList.toggle('active', state.font === 'han-serif')
        btnFontMono.classList.toggle('active', state.font === 'mono')
      }

      const applyTypography = () => {
        const fs = Math.max(12, Math.min(22, Number(state.fontSize) || 15))
        const lh = Math.max(1.4, Math.min(2.3, Number(state.lineHeight) || 1.8))
        state.fontSize = fs
        state.lineHeight = lh
        para.style.fontSize = `${fs}px`
        para.style.lineHeight = String(lh)
        try {
          if (typeof paraNext !== 'undefined' && paraNext) {
            paraNext.style.fontSize = `${fs}px`
            paraNext.style.lineHeight = String(lh)
          }
        } catch (_) {}
        try {
          for (let i = 0; i < fxTexts.length; i++) {
            const el = fxTexts[i]
            if (!el) continue
            el.style.fontSize = `${fs}px`
            el.style.lineHeight = String(lh)
          }
        } catch (_) {}
        if (dTypo) dTypo.textContent = `${fs} / ${lh}`
        if (typoSize) typoSize.textContent = String(fs)
        if (typoLine) typoLine.textContent = String(lh)
        if (state.simPage) {
          const pages = getPagesForChapter(state.chapterIndex)
          state.pageIndex = Math.max(0, Math.min(pages.length - 1, Number(state.pageIndex) || 0))
          para.textContent = pages[state.pageIndex] || ''
          try { if (typeof paraNext !== 'undefined' && paraNext) paraNext.textContent = '' } catch (_) {}
          reader.scrollTop = 0
          applyProgress()
          queueSave()
          queueSaveReadingState()
        }
      }

      const applyBlur = () => {
        document.documentElement.style.setProperty('--bg-blur', `${Math.round(state.blur)}px`)
        if (valBlur) valBlur.textContent = String(Math.round(state.blur))
        if (blur) blur.value = String(Math.round(state.blur))
      }

      const applyGlassOpacity = () => {
        const a = Math.max(0, Math.min(0.15, Number(state.glassOpacity) || 0))
        const ratio = a <= 0.0001 ? 0 : Math.max(0, Math.min(1, a / 0.15))
        const blurPx = Math.round(26 * ratio)
        const borderA = 0.10 * ratio
        const shadowA = 0.35 * ratio
        document.documentElement.style.setProperty('--card-alpha', String(a))
        document.documentElement.style.setProperty('--card-border-alpha', String(borderA))
        document.documentElement.style.setProperty('--card-blur', `${blurPx}px`)
        document.documentElement.style.setProperty('--card-shadow-alpha', String(shadowA))
        if (valOpacity) valOpacity.textContent = String(Math.round(a * 100))
        if (opacity) opacity.value = String(Math.round(a * 100))
      }

      const calcSimProgressFromPageIndex = (chapterIndex, pageIndex) => {
        try {
          const pages = getPagesForChapter(chapterIndex)
          if (!pages || pages.length < 2) return null
          const maxIdx = Math.max(0, pages.length - 1)
          const pi = Math.max(0, Math.min(maxIdx, Number(pageIndex) || 0))
          return clamp01((pi + 0.5) / Math.max(1, pages.length))
        } catch (_) {
          return null
        }
      }

      const calcSimPageIndexFromProgress = (chapterIndex, progress) => {
        try {
          const pages = getPagesForChapter(chapterIndex)
          const maxIdx = Math.max(0, (pages && pages.length ? pages.length - 1 : 0))
          const n = Math.max(1, pages && pages.length ? pages.length : 1)
          const p = clamp01(progress)
          const pi = Math.floor(p * n)
          return Math.max(0, Math.min(maxIdx, pi))
        } catch (_) {
          return 0
        }
      }

      const applyProgress = () => {
        const p = clamp01(state.progress)
        pct.textContent = `${Math.round(p * 100)}%`
        bar.style.width = `${Math.round(p * 100)}%`
        if (dProgress) dProgress.textContent = `${Math.round(p * 100)}%`
      }

      const applyChapter = (index, opts = {}) => {
        const keepProgress = !!(opts && opts.keepProgress)
        const prevCh = Math.max(0, Number(state.chapterIndex) || 0)
        const prevPage = Math.max(0, Number(state.pageIndex) || 0)
        state.chapterIndex = Math.max(0, Number(index) || 0)
        const len = (typeof chapterCount === 'function') ? chapterCount() : (Array.isArray(chapters) ? chapters.length : 0)
        if (!len) {
          kicker.textContent = 'CH 1'
          h1.textContent = ''
          para.textContent = '加载中…'
          applyProgress()
          if (dChapter) dChapter.textContent = 'CH 1'
          queueSave()
          return
        }
        const idx = Math.max(0, state.chapterIndex) % Math.max(1, len)
        kicker.textContent = `CH ${idx + 1}`
        h1.textContent = (typeof getChapterTitle === 'function') ? getChapterTitle(idx) : (chapters[idx] ? chapters[idx].title : '')
        if (state.simPage) {
          const pages = getPagesForChapter(state.chapterIndex)
          if (!pages || pages.length === 0) {
            if (!keepProgress || prevCh !== state.chapterIndex) state.pageIndex = 0
            para.textContent = '加载中…'
            reader.scrollTop = 0
          } else {
            if (keepProgress) state.pageIndex = calcSimPageIndexFromProgress(state.chapterIndex, state.progress)
            else { state.pageIndex = 0; state.progress = 0 }
            state.pageIndex = Math.max(0, Math.min(Math.max(0, pages.length - 1), Number(state.pageIndex) || 0))
            para.textContent = pages[Math.max(0, Math.min(Math.max(0, pages.length - 1), Number(state.pageIndex) || 0))] || ''
            reader.scrollTop = 0
          }
        } else {
          para.textContent = (typeof getChapterText === 'function') ? getChapterText(idx) : (chapters[idx] ? chapters[idx].text : '')
          if (!keepProgress) {
            reader.scrollTop = 0
            state.progress = 0
          }
        }
        if (!para.textContent) {
          const hasBook = !!(window.__activeBookId || (window.__activeBookMeta && window.__activeBookMeta.book_id))
          const err = window.__activeBookLoadError ? String(window.__activeBookLoadError) : ''
          if (hasBook) {
            para.textContent = err ? `正文加载失败：${err}\n\n点击重试` : '正文加载中…\n\n点击重试'
          }
        }
        applyProgress()
        if (dChapter) dChapter.textContent = `CH ${idx + 1}`
        queueSave()
        queueSaveReadingState()
      }

      const renderChapter = (opts) => applyChapter(state.chapterIndex, opts)

      const applyModeButtons = () => {
        if (modeRain) modeRain.classList.toggle('on', state.mode === 'rain')
        if (modeStar) modeStar.classList.toggle('on', state.mode !== 'rain')
      }

      let videoBlocked = false
      let videoHasFrame = false
      let videoWaitHideHandle = 0
      let videoVisualBound = false
      const setBgVideoOpacity = (v) => {
        try { document.documentElement.style.setProperty('--bg-video-op', String(v)) } catch (_) {}
      }
      const bindVideoVisual = () => {
        if (videoVisualBound) return
        videoVisualBound = true
        setBgVideoOpacity(0)
        try {
          vid.addEventListener('loadstart', () => {
            videoHasFrame = false
            setBgVideoOpacity(0)
          })
          vid.addEventListener('loadeddata', () => {
            videoHasFrame = true
            setBgVideoOpacity(1)
          })
          vid.addEventListener('waiting', () => {
            if (!videoHasFrame) return
            clearTimeout(videoWaitHideHandle)
            videoWaitHideHandle = setTimeout(() => setBgVideoOpacity(0), 220)
          })
          vid.addEventListener('playing', () => {
            videoHasFrame = true
            clearTimeout(videoWaitHideHandle)
            setBgVideoOpacity(1)
          })
        } catch (_) {}
      }
      const isNotAllowed = (err) => {
        const name = err && err.name ? String(err.name) : ''
        const msg = err && err.message ? String(err.message) : ''
        return /NotAllowed/i.test(name) || /NotAllowed/i.test(msg) || /gesture/i.test(msg)
      }

      const tryPlayVideo = (fromUser = false) => {
        try {
          const p = vid.play()
          if (p && typeof p.then === 'function') {
            p.then(() => {
              videoBlocked = false
              try { playmask.classList.remove('on') } catch (_) {}
            }).catch((err) => {
              if (isNotAllowed(err)) {
                videoBlocked = true
                return
              }
              videoBlocked = false
            })
            return
          }
          videoBlocked = false
          try { playmask.classList.remove('on') } catch (_) {}
        } catch (err) {
          if (isNotAllowed(err)) {
            videoBlocked = true
            return
          }
          videoBlocked = false
        }
      }

      let wantedVideoSrc = ''
      const applyMode = (fromUser = false) => {
        applyModeButtons()
        bindVideoVisual()
        try {
          const nextSrc = srcFor(state.mode)
          if (wantedVideoSrc !== nextSrc) {
            wantedVideoSrc = nextSrc
            videoHasFrame = false
            setBgVideoOpacity(0)
            vid.src = nextSrc
          }
        } catch (_) {}
        tryPlayVideo(fromUser)
      }

      const updateThemeCards = () => {
        const setSel = (el, on) => {
          if (!el) return
          el.classList.toggle('sel', !!on)
          const ck = el.querySelector('.theme-check')
          if (ck) ck.style.display = on ? 'flex' : 'none'
        }
        setSel(themeBright, state.themePreset === 'bright')
        setSel(themeGirl, state.themePreset === 'girl')
        setSel(themeZen, state.themePreset === 'zen')
      }

      const applyThemePreset = (key) => {
        const k = (key === 'girl' || key === 'zen' || key === 'bright') ? key : 'bright'
        state.themePreset = k
        if (k === 'girl') {
          state.mode = 'star'
          state.blur = 14
          state.noise = 0.12
        } else if (k === 'zen') {
          state.mode = 'rain'
          state.blur = 12
          state.noise = 0.08
        } else {
          state.mode = 'rain'
          state.blur = 8
          state.noise = 0.06
        }
        applyBlur()
        try { valNoise.textContent = String(Math.round(clamp01(state.noise) * 100)); noise.value = String(Math.round(clamp01(state.noise) * 100)) } catch (_) {}
        try { applyAudio() } catch (_) {}
        try { applyMode(true) } catch (_) {}
        updateThemeCards()
        queueSave()
        pokeUi({ showTop: true })
      }

      const renderChapters = () => {
        const wrap = document.getElementById('chapters')
        if (!wrap) return
        wrap.innerHTML = ''
        const len = (typeof chapterCount === 'function') ? chapterCount() : (Array.isArray(chapters) ? chapters.length : 0)
        let activeEl = null
        for (let idx = 0; idx < len; idx++) {
          const title = (typeof getChapterTitle === 'function') ? getChapterTitle(idx) : (chapters[idx] ? chapters[idx].title : '')
          const b = document.createElement('button')
          b.type = 'button'
          const on = (idx === (state.chapterIndex % Math.max(1, len)))
          b.className = 'item' + (on ? ' on' : '')
          b.innerHTML = `<span class="n">CH ${idx + 1}</span><span class="t">${title}</span>`
          b.addEventListener('click', () => {
            state.chapterIndex = idx
            renderChapter()
            renderChapters()
            closeSheet()
            pokeUi()
          })
          wrap.appendChild(b)
          if (on) activeEl = b
        }
        if (!activeEl) return
        const centerActive = () => {
          try {
            const panel = document.getElementById('panel-list')
            if (!panel) { activeEl.scrollIntoView({ block: 'center' }); return }
            const sheetScroll = panel.closest('.sheet-scroll')
            const scroller = (sheetScroll && (sheetScroll.scrollHeight - sheetScroll.clientHeight > 2)) ? sheetScroll : panel
            const list = document.getElementById('chapters')
            const scr = scroller.getBoundingClientRect()
            let viewTop = Number(scr.top) || 0
            let viewBottom = Number(scr.bottom) || 0
            if (list && typeof list.getBoundingClientRect === 'function') {
              const lr = list.getBoundingClientRect()
              viewTop = Math.max(viewTop, Number(lr.top) || 0)
              viewBottom = Math.min(viewBottom, Number(lr.bottom) || 0)
              if (viewBottom - viewTop < 8) {
                viewTop = Number(scr.top) || 0
                viewBottom = Number(scr.bottom) || 0
              }
            }
            const ar = activeEl.getBoundingClientRect()
            const cur = Number(scroller.scrollTop) || 0
            const centerA = (Number(ar.top) + Number(ar.bottom)) * 0.5
            const centerS = (viewTop + viewBottom) * 0.5
            const target = cur + (centerA - centerS)
            const max = Math.max(0, (Number(scroller.scrollHeight) || 0) - (Number(scroller.clientHeight) || 0))
            scroller.scrollTop = Math.max(0, Math.min(max, target))
          } catch (_) {
            try { activeEl.scrollIntoView({ block: 'center' }) } catch (_) {}
          }
        }
        requestAnimationFrame(() => centerActive())
        setTimeout(() => centerActive(), 120)
        setTimeout(() => centerActive(), 320)
        setTimeout(() => centerActive(), 560)
      }

      let lastScrollAt = 0
      let rsSaveHandle = 0
      const saveReadingStateNow = () => {
        try {
          const bid = String(window.__activeBookId || (window.__activeBookMeta && window.__activeBookMeta.book_id) || '')
          if (!bid) return
          const p = clamp01(state.progress)
          const out = {
            chapterIndex: Math.max(0, Number(state.chapterIndex) || 0),
            pageIndex: Math.max(0, Number(state.pageIndex) || 0),
            progress: p,
          }
          try {
            const k = `flowspace.reading.book.${bid}`
            const raw = JSON.stringify(Object.assign({ at: Date.now() }, out))
            if (window.plus && plus.storage && typeof plus.storage.setItem === 'function') plus.storage.setItem(k, raw)
            else localStorage.setItem(k, raw)
          } catch (_) {}
          if (!window.FlowBooks || typeof window.FlowBooks.saveReadingState !== 'function') return
          window.FlowBooks.saveReadingState(bid, out).catch(() => {})
        } catch (_) {}
      }
      const queueSaveReadingState = () => {
        clearTimeout(rsSaveHandle)
        rsSaveHandle = setTimeout(() => {
          saveReadingStateNow()
        }, 220)
      }
      const flushSaveReadingState = () => {
        try { clearTimeout(rsSaveHandle) } catch (_) {}
        rsSaveHandle = 0
        saveReadingStateNow()
      }
      const updateProgressFromScroll = () => {
        if (state.simPage) return
        lastScrollAt = Date.now()
        const top = reader.scrollTop || 0
        const denom = Math.max(1, (reader.scrollHeight || 0) - (reader.clientHeight || 0))
        state.progress = clamp01(top / denom)
        applyProgress()
        queueSave()
        queueSaveReadingState()
      }

      const on = (el, type, handler, options) => {
        if (!el) return
        try {
          if (options !== undefined) el.addEventListener(type, handler, options)
          else el.addEventListener(type, handler)
        } catch (_) {
          try { el.addEventListener(type, handler, false) } catch (_) {}
        }
      }

      const bindTap = (el, handler) => {
        if (!el) return
        let last = 0
        const fire = (e) => {
          const now = Date.now()
          if (now - last < 320) return
          last = now
          handler(e)
        }
        on(el, 'click', fire)
        on(el, 'touchend', fire, { passive: true })
      }

      const bindTapWithMoveGuard = (el, handler) => {
        if (!el) return
        let sx = 0
        let sy = 0
        let moved = false
        let psx = 0
        let psy = 0
        let pmoved = false
        on(el, 'touchstart', (e) => {
          if (e && e.touches && e.touches.length > 1) return
          const t = (e && e.touches && e.touches[0]) ? e.touches[0] : null
          sx = Number(t && t.clientX) || 0
          sy = Number(t && t.clientY) || 0
          moved = false
        }, { passive: true })
        on(el, 'touchmove', (e) => {
          if (e && e.touches && e.touches.length > 1) return
          const t = (e && e.touches && e.touches[0]) ? e.touches[0] : null
          const x = Number(t && t.clientX) || 0
          const y = Number(t && t.clientY) || 0
          const dx = x - sx
          const dy = y - sy
          const ax = Math.abs(dx)
          const ay = Math.abs(dy)
          if ((ax > 14 && ax > ay + 6) || ay > 20) moved = true
        }, { passive: true })
        on(el, 'touchend', (e) => {
          if (moved) return
          handler(e)
        }, { passive: true })
        on(el, 'pointerdown', (e) => {
          if (!e || e.button !== 0) return
          if (e.isPrimary === false) return
          psx = Number(e.clientX) || 0
          psy = Number(e.clientY) || 0
          pmoved = false
        }, { passive: true })
        on(el, 'pointermove', (e) => {
          if (!e || e.isPrimary === false) return
          const x = Number(e.clientX) || 0
          const y = Number(e.clientY) || 0
          const dx = x - psx
          const dy = y - psy
          const ax = Math.abs(dx)
          const ay = Math.abs(dy)
          if ((ax > 14 && ax > ay + 6) || ay > 20) pmoved = true
        }, { passive: true })
        on(el, 'pointerup', (e) => {
          if (!e || e.isPrimary === false) return
          if (pmoved) return
          handler(e)
        }, { passive: true })
        on(el, 'click', handler)
      }

      on(topZone, 'click', () => pokeUi({ showTop: true }))
      try {
        let tzOn = false
        let tzSX = 0
        let tzSY = 0
        let tzTrig = false
        on(topZone, 'touchstart', (e) => {
          if (!e || !e.touches || e.touches.length !== 1) return
          const t = e.touches[0]
          tzOn = true
          tzTrig = false
          tzSX = Number(t.clientX) || 0
          tzSY = Number(t.clientY) || 0
        }, { passive: true })
        on(topZone, 'touchmove', (e) => {
          if (!tzOn || tzTrig) return
          if (!e || !e.touches || e.touches.length !== 1) return
          const t = e.touches[0]
          const x = Number(t.clientX) || 0
          const y = Number(t.clientY) || 0
          const dx = x - tzSX
          const dy = y - tzSY
          if (dy < 16) return
          if (Math.abs(dx) > 16) return
          tzTrig = true
          if (e && typeof e.preventDefault === 'function') e.preventDefault()
          pokeUi({ showTop: true })
        }, { passive: false })
        on(topZone, 'touchend', () => { tzOn = false; tzTrig = false; tzSX = 0; tzSY = 0 }, { passive: true })
      } catch (_) {}
      on(document, 'touchstart', () => pokeUi(), { passive: true })
      const canTapOpen = () => Date.now() - lastScrollAt > 220
      const tryRetryLoad = () => {
        const t = para ? String(para.textContent || '') : ''
        if (!t || !/点击重试/.test(t)) return false
        const id = String(window.__activeBookId || (window.__activeBookMeta && window.__activeBookMeta.book_id) || '')
        if (!id) return false
        if (!window.FlowBooks || typeof window.FlowBooks.reloadActiveText !== 'function') return false
        try { para.textContent = '正在重试…' } catch (_) {}
        Promise.resolve().then(async () => {
          try { await window.FlowBooks.reloadActiveText(id) } catch (_) {}
          try { renderChapter(); renderChapters(); applyReadingMode(); applyProgress() } catch (_) {}
        })
        return true
      }
      const openFromReaderTap = () => {
        if (!canTapOpen()) return
        if (tryRetryLoad()) return
        try {
          if (!toolbar.classList.contains('open')) setPanel('tune')
        } catch (_) {}
        pokeUi()
      }
      bindTapWithMoveGuard(reader, (e) => { if (!state.simPage) openFromReaderTap(e) })
      bindTapWithMoveGuard(para, (e) => { if (!state.simPage) openFromReaderTap(e) })

      let gValid = false
      let gMoved = false
      let gSX = 0
      let gSY = 0
      let gTarget = null
      const isInTextArea = (node) => {
        if (!node) return false
        try { if (toolbar && toolbar.contains(node)) return false } catch (_) {}
        try { if (para && para.contains(node)) return true } catch (_) {}
        try { if (reader && reader.contains(node)) return true } catch (_) {}
        return false
      }
      on(document, 'touchstart', (e) => {
        const touches = e && e.touches ? e.touches : []
        if (touches.length !== 1) {
          gValid = false
          return
        }
        const t = touches[0]
        gValid = true
        gMoved = false
        gSX = Number(t.clientX) || 0
        gSY = Number(t.clientY) || 0
        gTarget = e ? e.target : null
      }, { passive: true, capture: true })
      on(document, 'touchmove', (e) => {
        if (!gValid) return
        const touches = e && e.touches ? e.touches : []
        if (touches.length !== 1) return
        const t = touches[0]
        const x = Number(t.clientX) || 0
        const y = Number(t.clientY) || 0
        const dx = x - gSX
        const dy = y - gSY
        const ax = Math.abs(dx)
        const ay = Math.abs(dy)
        if ((ax > 14 && ax > ay + 6) || ay > 20) gMoved = true
      }, { passive: true, capture: true })
      on(document, 'touchend', () => {
        if (!state.simPage && gValid && !gMoved && isInTextArea(gTarget) && canTapOpen()) openFromReaderTap()
        gValid = false
        gMoved = false
        gTarget = null
        gSX = 0
        gSY = 0
      }, { passive: true, capture: true })

      let handleStartY = 0
      let handleDy = 0
      on(sheetHandle, 'touchstart', (e) => {
        const y = (e && e.touches && e.touches[0] && typeof e.touches[0].clientY === 'number') ? e.touches[0].clientY : 0
        handleStartY = Number(y) || 0
        handleDy = 0
      }, { passive: true })
      on(sheetHandle, 'touchmove', (e) => {
        const y = (e && e.touches && e.touches[0] && typeof e.touches[0].clientY === 'number') ? e.touches[0].clientY : 0
        handleDy = (Number(y) || 0) - handleStartY
      }, { passive: true })
      on(sheetHandle, 'touchend', () => {
        if (handleDy < -24) setPanel('tune')
        if (handleDy > 24) closeSheet()
        if (Math.abs(handleDy) < 10) {
          if (toolbar.classList.contains('open')) closeSheet()
          else setPanel('tune')
        }
        handleStartY = 0
        handleDy = 0
      })

      const sizeOpts = [14, 15, 16, 18]
      const lineOpts = [1.6, 1.8, 2.0]

      const openThemeSelectInApp = () => {
        try {
          if (!window.plus || !plus.webview) return false
          const js = "try{uni.navigateTo({url:'/pages/mobile/themeSelect'})}catch(_){ }"
          const cur = plus.webview.currentWebview && plus.webview.currentWebview()
          const parent = cur && ((typeof cur.opener === 'function' && cur.opener()) || (typeof cur.parent === 'function' && cur.parent()))
          if (parent && typeof parent.evalJS === 'function') { parent.evalJS(js); return true }
          const launch = plus.webview.getLaunchWebview && plus.webview.getLaunchWebview()
          if (launch && typeof launch.evalJS === 'function') { launch.evalJS(js); return true }
        } catch (_) {}
        return false
      }

      const openNoiseSelectInApp = () => {
        try {
          if (!window.plus || !plus.webview) return false
          const js = "try{uni.navigateTo({url:'/pages/mobile/noiseSelect'})}catch(_){ }"
          const cur = plus.webview.currentWebview && plus.webview.currentWebview()
          const parent = cur && ((typeof cur.opener === 'function' && cur.opener()) || (typeof cur.parent === 'function' && cur.parent()))
          if (parent && typeof parent.evalJS === 'function') { parent.evalJS(js); return true }
          const launch = plus.webview.getLaunchWebview && plus.webview.getLaunchWebview()
          if (launch && typeof launch.evalJS === 'function') { launch.evalJS(js); return true }
        } catch (_) {}
        return false
      }

      let wakeSentinel = null
      let navReapplyBound = false
      let navKeepHandle = 0
      const runOnUiThread = (fn) => {
        try {
          if (!window.plus || !plus.android) return false
          const main = plus.android.runtimeMainActivity()
          if (!main || typeof main.runOnUiThread !== 'function') return false
          const Runnable = plus.android.implements('java.lang.Runnable', { run: fn })
          main.runOnUiThread(new Runnable())
          return true
        } catch (_) {}
        return false
      }
      const applyStatusBar = () => {
        try {
          if (!window.plus || !plus.navigator || typeof plus.navigator.setFullscreen !== 'function') return
          plus.navigator.setFullscreen(!!state.hideStatusBar)
        } catch (_) {}
      }
      const setSystemNavHidden = (on) => {
        try {
          if (!window.plus || !plus.android) return false
          if (!plus.os || plus.os.name !== 'Android') return false
          const applyFlags = () => {
            try {
              const main = plus.android.runtimeMainActivity()
              const win = main.getWindow()
              const decor = win.getDecorView()
              plus.android.importClass(decor)
              try { plus.android.importClass(win) } catch (_) {}
              let sdk = 0
              try {
                const BuildVersion = plus.android.importClass('android.os.Build$VERSION')
                sdk = Number(BuildVersion.SDK_INT) || 0
              } catch (_) {}
              if (sdk >= 30) {
                try {
                  const WindowInsets = plus.android.importClass('android.view.WindowInsets')
                  const WindowInsetsController = plus.android.importClass('android.view.WindowInsetsController')
                  const controller = win.getInsetsController()
                  if (controller) {
                    if (on) {
                      controller.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE)
                      controller.hide(WindowInsets.Type.navigationBars())
                    } else {
                      controller.show(WindowInsets.Type.navigationBars())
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
              } else {
                decor.setSystemUiVisibility(View.SYSTEM_UI_FLAG_VISIBLE)
              }
            } catch (_) {}
          }
          if (runOnUiThread(applyFlags)) return true
          applyFlags()
          return true
        } catch (_) {}
        return false
      }
      const applyNavBar = () => {
        const ok = setSystemNavHidden(!!state.hideNavBar)
        if (!ok) return
        if (!!state.hideNavBar) {
          if (!navReapplyBound) {
            navReapplyBound = true
            on(document, 'touchend', () => { try { if (state.hideNavBar) setSystemNavHidden(true) } catch (_) {} }, { passive: true })
            on(document, 'visibilitychange', () => { try { if (document.visibilityState === 'visible' && state.hideNavBar) setSystemNavHidden(true) } catch (_) {} })
            try {
              if (window.plus && plus.webview && typeof plus.webview.currentWebview === 'function') {
                const wv = plus.webview.currentWebview()
                if (wv && typeof wv.addEventListener === 'function') {
                  wv.addEventListener('show', () => { try { if (state.hideNavBar) setSystemNavHidden(true) } catch (_) {} }, false)
                }
              }
            } catch (_) {}
          }
          clearInterval(navKeepHandle)
          navKeepHandle = setInterval(() => { try { if (state.hideNavBar) setSystemNavHidden(true) } catch (_) {} }, 3500)
        } else {
          clearInterval(navKeepHandle)
          navKeepHandle = 0
        }
      }
      const applyKeepAwake = async () => {
        const onFlag = !!state.keepAwake
        try {
          if (window.plus && plus.device && typeof plus.device.setWakelock === 'function') {
            plus.device.setWakelock(onFlag)
            return
          }
        } catch (_) {}
        try {
          if (!('wakeLock' in navigator) || !navigator.wakeLock) return
          if (!onFlag) {
            if (wakeSentinel) { await wakeSentinel.release().catch(() => {}); wakeSentinel = null }
            return
          }
          if (wakeSentinel && !wakeSentinel.released) return
          wakeSentinel = await navigator.wakeLock.request('screen')
        } catch (_) {}
      }
      const applyDeviceToggles = () => {
        try { applyStatusBar() } catch (_) {}
        try { applyNavBar() } catch (_) {}
        try { Promise.resolve(applyKeepAwake()) } catch (_) {}
      }

      actTheme.addEventListener('click', () => { openThemeSelectInApp(); pokeUi() })
      actBlur.addEventListener('click', () => { setPanel('tune'); setSub('blur'); pokeUi() })
      if (typeof actOpacity !== 'undefined' && actOpacity) actOpacity.addEventListener('click', () => { setPanel('tune'); setSub('opacity'); pokeUi() })
      actNoise.addEventListener('click', () => { setPanel('tune'); setSub('noise'); openSoundMenu(); pokeUi() })
      actFont.addEventListener('click', () => { setPanel('tune'); setSub('font'); pokeUi() })
      actSize.addEventListener('click', () => { setPanel('tune'); setSub('size'); pokeUi() })
      actPara.addEventListener('click', () => { setPanel('tune'); setSub('para'); pokeUi() })
      actLocate.addEventListener('click', () => {
        const denom = Math.max(1, (reader.scrollHeight || 0) - (reader.clientHeight || 0))
        reader.scrollTop = Math.round(clamp01(state.progress) * denom)
        pokeUi()
      })
      actPage.addEventListener('click', () => {
        state.flipMode = true
        state.simPage = false
        applyReadingMode()
        applyMoreActive()
        queueSave()
        try { (window.plus && plus.nativeUI && plus.nativeUI.toast) ? plus.nativeUI.toast('已切换：上下翻页（滑动阅读区）') : void 0 } catch(_){}
        pokeUi()
      })
      actSim.addEventListener('click', () => {
        state.simPage = true
        state.flipMode = false
        try {
          const pages = getPagesForChapter(state.chapterIndex)
          const denom = Math.max(1, pages.length - 1)
          state.pageIndex = Math.max(0, Math.min(denom, Math.round(clamp01(state.progress) * denom)))
        } catch (_) {}
        applyReadingMode()
        applyMoreActive()
        queueSave()
        queueSaveReadingState()
        try { (window.plus && plus.nativeUI && plus.nativeUI.toast) ? plus.nativeUI.toast('已切换：仿真翻页（点左右翻页）') : void 0 } catch(_){}
        pokeUi()
      })
      actSearch.addEventListener('click', () => {
        setPanel('search')
        try { queueRenderSearch() } catch (_) {}
        pokeUi()
      })
      if (searchInput) {
        searchInput.addEventListener('keydown', (e) => {
          if (!e) return
          if (e.key === 'Enter') { try { startSearch() } catch (_) {} ; pokeUi(); return }
        })
        searchInput.addEventListener('input', () => {
          clearTimeout(searchDebounceHandle)
          searchDebounceHandle = setTimeout(() => { try { startSearch() } catch (_) {} }, 260)
        })
      }
      if (searchGo) searchGo.addEventListener('click', () => { try { startSearch() } catch (_) {} ; pokeUi() })
      if (searchClear) searchClear.addEventListener('click', () => {
        if (searchInput) searchInput.value = ''
        try { startSearch('') } catch (_) {}
        pokeUi()
      })
      if (searchPrev) searchPrev.addEventListener('click', () => {
        const n = searchState.hits.length
        if (!n) return
        const nextIdx = (searchState.active <= 0) ? (n - 1) : (searchState.active - 1)
        jumpToHit(nextIdx).catch(() => {})
        pokeUi()
      })
      if (searchNext) searchNext.addEventListener('click', () => {
        const n = searchState.hits.length
        if (!n) return
        const nextIdx = (searchState.active >= n - 1) ? 0 : (searchState.active + 1)
        jumpToHit(nextIdx).catch(() => {})
        pokeUi()
      })
      if (searchResults) searchResults.addEventListener('click', (e) => {
        const el = e && e.target ? e.target.closest('button[data-hit]') : null
        if (!el) return
        const idx = Number(el.dataset.hit)
        jumpToHit(idx).catch(() => {})
        pokeUi()
      })
      if (typeof actStatusBar !== 'undefined' && actStatusBar) actStatusBar.addEventListener('click', () => {
        state.hideStatusBar = !state.hideStatusBar
        applyDeviceToggles()
        applyMoreActive()
        queueSave()
        try { (window.plus && plus.nativeUI && plus.nativeUI.toast) ? plus.nativeUI.toast(state.hideStatusBar ? '已隐藏状态栏' : '已显示状态栏') : void 0 } catch(_){}
        pokeUi()
      })
      if (typeof actNavBar !== 'undefined' && actNavBar) actNavBar.addEventListener('click', () => {
        state.hideNavBar = !state.hideNavBar
        applyDeviceToggles()
        applyMoreActive()
        queueSave()
        try { (window.plus && plus.nativeUI && plus.nativeUI.toast) ? plus.nativeUI.toast(state.hideNavBar ? '已隐藏手机导航' : '已显示手机导航') : void 0 } catch(_){}
        pokeUi()
      })
      if (typeof actAwake !== 'undefined' && actAwake) actAwake.addEventListener('click', () => {
        state.keepAwake = !state.keepAwake
        applyDeviceToggles()
        applyMoreActive()
        queueSave()
        try { (window.plus && plus.nativeUI && plus.nativeUI.toast) ? plus.nativeUI.toast(state.keepAwake ? '屏幕常亮已开启' : '屏幕常亮已关闭') : void 0 } catch(_){}
        pokeUi()
      })
      tabDetail.addEventListener('click', () => { setPanel('detail'); pokeUi() })
      tabCatalog.addEventListener('click', () => { setPanel('list'); pokeUi() })
      tabMore.addEventListener('click', () => { setPanel('tune'); pokeUi() })
      typoSize.addEventListener('click', () => {
        setPanel('tune')
        setSub('size')
        const cur = Number(state.fontSize) || 15
        const idx = Math.max(0, sizeOpts.indexOf(cur))
        state.fontSize = sizeOpts[(idx + 1) % sizeOpts.length]
        applyTypography()
        queueSave()
        pokeUi()
      })
      typoLine.addEventListener('click', () => {
        setPanel('tune')
        setSub('para')
        const cur = Number(state.lineHeight) || 1.8
        const idx = Math.max(0, lineOpts.indexOf(cur))
        state.lineHeight = lineOpts[(idx + 1) % lineOpts.length]
        applyTypography()
        queueSave()
        pokeUi()
      })

      mask.addEventListener('click', (e) => {
        const now = Date.now()
        if (now - (lastSheetOpenAt || 0) < 260) {
          try { if (e && e.preventDefault) e.preventDefault() } catch (_) {}
          try { if (e && e.stopPropagation) e.stopPropagation() } catch (_) {}
          return
        }
        closeSheet()
        pokeUi()
      })

      if (themeBack) themeBack.addEventListener('click', () => { setSub('theme'); pokeUi() })
      if (themeAdd) themeAdd.addEventListener('click', () => {
        try { (window.plus && plus.nativeUI && plus.nativeUI.toast) ? plus.nativeUI.toast('自定义主题待接入') : void 0 } catch(_){}
        pokeUi()
      })
      if (themeBright) themeBright.addEventListener('click', () => { setPanel('tune'); setSub('theme'); applyThemePreset('bright') })
      if (themeGirl) themeGirl.addEventListener('click', () => { setPanel('tune'); setSub('theme'); applyThemePreset('girl') })
      if (themeZen) themeZen.addEventListener('click', () => { setPanel('tune'); setSub('theme'); applyThemePreset('zen') })

      btnFontHand.addEventListener('click', () => { state.font = 'hand'; applyFont(); queueSave(); pokeUi() })
      btnFontSerif.addEventListener('click', () => { state.font = 'serif'; applyFont(); queueSave(); pokeUi() })
      btnFontSans.addEventListener('click', () => { state.font = 'sans'; applyFont(); queueSave(); pokeUi() })
      btnFontNotoSans.addEventListener('click', () => { state.font = 'noto-sans'; applyFont(); queueSave(); pokeUi() })
      btnFontHanSans.addEventListener('click', () => { state.font = 'han-sans'; applyFont(); queueSave(); pokeUi() })
      btnFontHanSerif.addEventListener('click', () => { state.font = 'han-serif'; applyFont(); queueSave(); pokeUi() })
      btnFontMono.addEventListener('click', () => { state.font = 'mono'; applyFont(); queueSave(); pokeUi() })

      blur.addEventListener('input', () => { state.blur = Math.max(0, Math.min(26, Number(blur.value) || 0)); applyBlur(); queueSave(); pokeUi() })
      if (opacity) opacity.addEventListener('input', () => { state.glassOpacity = Math.max(0, Math.min(0.15, (Number(opacity.value) || 0) / 100)); applyGlassOpacity(); queueSave(); pokeUi() })
      noise.addEventListener('input', () => { state.noise = clamp01((Number(noise.value) || 0) / 100); valNoise.textContent = String(Number(noise.value) || 0); applyAudio(); queueSave(); pokeUi() })
      if (soundBack) soundBack.addEventListener('click', () => { try { renderSoundCats() } catch (_) {} ; pokeUi() })
      if (soundStop) soundStop.addEventListener('click', () => {
        state.soundId = ''
        queueSave()
        try { stopSound() } catch (_) {}
        try { syncSoundUi() } catch (_) {}
        pokeUi()
      })
      if (soundClose) soundClose.addEventListener('click', () => { closeSoundMenu(); pokeUi() })
      if (soundList) soundList.addEventListener('click', (e) => {
        const catBtn = e && e.target ? e.target.closest('button[data-cat]') : null
        if (catBtn) {
          try { renderSoundItems(String(catBtn.dataset.cat || '')) } catch (_) {}
          pokeUi()
          return
        }
        const el = e && e.target ? e.target.closest('button[data-sid]') : null
        if (!el) return
        state.soundId = String(el.dataset.sid || '')
        queueSave()
        syncSoundUi()
        closeSoundMenu()
        applyAudio({ fromUser: true })
        pokeUi()
      })

      const applyReadingMode = () => {
        try { uiRoot.classList.toggle('sim-page', !!state.simPage) } catch (_) {}
        try { reader.style.overflow = state.simPage ? 'hidden' : 'auto' } catch (_) {}
        try { reader.style.touchAction = state.simPage ? 'none' : '' } catch (_) {}
        if (prev) prev.textContent = state.simPage ? '上一页' : '上一章'
        if (next) next.textContent = state.simPage ? '下一页' : '下一章'
        const len = (typeof chapterCount === 'function') ? chapterCount() : (Array.isArray(chapters) ? chapters.length : 0)
        if (!len) return
        const idx = Math.max(0, Number(state.chapterIndex) || 0) % Math.max(1, len)
        if (state.simPage) {
          const pages = getPagesForChapter(state.chapterIndex)
          state.pageIndex = Math.max(0, Math.min(pages.length - 1, Number(state.pageIndex) || 0))
          para.textContent = pages[state.pageIndex] || ''
          reader.scrollTop = 0
          applyProgress()
        } else {
          para.textContent = (typeof getChapterText === 'function') ? getChapterText(idx) : (chapters[idx] ? chapters[idx].text : '')
          const denom = Math.max(1, (reader.scrollHeight || 0) - (reader.clientHeight || 0))
          reader.scrollTop = Math.round(clamp01(state.progress) * denom)
          applyProgress()
        }
      }

      const switchChapter = (delta) => {
        if (fxRunning) return
        const len = (typeof chapterCount === 'function') ? chapterCount() : (Array.isArray(chapters) ? chapters.length : 0)
        const cur = Math.max(0, Number(state.chapterIndex) || 0)
        const nextIdx = delta < 0 ? Math.max(0, cur - 1) : (cur + 1)
        const oldText = para.textContent || ((typeof getChapterText === 'function') ? getChapterText(cur) : '')
        let nextText = ((typeof getChapterText === 'function') ? getChapterText(nextIdx) : '')
        if (state.simPage) {
          const pages = getPagesForChapter(nextIdx)
          nextText = pages[0] || ''
        }
        playTextSmokeFx(oldText, nextText, () => { applyChapter(nextIdx); renderChapters(); pokeUi() })
      }

      const pageTurn = (dir) => {
        if (!state.simPage) return
        if (fxRunning) return
        const pages = getPagesForChapter(state.chapterIndex)
        const cur = Math.max(0, Math.min(pages.length - 1, Number(state.pageIndex) || 0))
        const next = cur + (dir > 0 ? 1 : -1)
        if (next >= pages.length) { switchChapter(1); return }
        if (next < 0) { switchChapter(-1); return }
        const oldText = para.textContent || ''
        const nextText = pages[next] || ''
        playTextSmokeFx(oldText, nextText, () => {
          state.pageIndex = next
          para.textContent = nextText
          reader.scrollTop = 0
          const p = calcSimProgressFromPageIndex(state.chapterIndex, state.pageIndex)
          if (p !== null) state.progress = p
          applyProgress()
          queueSave()
          queueSaveReadingState()
          pokeUi()
        })
      }

      on(reader, 'scroll', updateProgressFromScroll, { passive: true })
      on(reader, 'touchmove', (e) => {
        if (!state.simPage) return
        if (!e || e.cancelable === false) return
        if (typeof e.preventDefault === 'function') e.preventDefault()
      }, { passive: false })
      on(reader, 'wheel', (e) => {
        if (!state.simPage) return
        if (!e || e.cancelable === false) return
        if (typeof e.preventDefault === 'function') e.preventDefault()
      }, { passive: false })
      bindTap(prev, () => { state.simPage ? pageTurn(-1) : switchChapter(-1) })
      bindTap(next, () => { state.simPage ? pageTurn(1) : switchChapter(1) })
      bindTapWithMoveGuard(reader, () => {})
      try {
        if (typeof card === 'undefined' || !card || typeof cardNext === 'undefined' || !cardNext) throw new Error('no-card')
        let swOn = false
        let swSX = 0
        let swSY = 0
        let swDX = 0
        let swDir = 0
        let swW = 0
        const swGap = 12
        let swHasTarget = false
        let swTargetCh = 0
        let swTargetPage = 0

        const getSwWidth = () => {
          try {
            const r = card.getBoundingClientRect()
            const w = Number(r && r.width) || 0
            if (w > 1) return w
          } catch (_) {}
          return Math.max(1, card.clientWidth || window.innerWidth || 1)
        }

        const clearSw = () => {
          swOn = false
          swSX = 0
          swSY = 0
          swDX = 0
          swDir = 0
          const w = Math.max(1, swW || getSwWidth())
          swW = 0
          swHasTarget = false
          swTargetCh = 0
          swTargetPage = 0
          try {
            if (typeof paraNext !== 'undefined' && paraNext) {
              paraNext.textContent = ''
              paraNext.style.transition = ''
            }
          } catch (_) {}
          try { card.style.transition = '' } catch (_) {}
          try { cardNext.style.transition = '' } catch (_) {}
          try { cardNext.style.opacity = '0' } catch (_) {}
          try { card.style.transform = 'translateX(0px)' } catch (_) {}
          try { cardNext.style.transform = `translateX(${w + swGap}px)` } catch (_) {}
        }

        const setSwTransform = (dx) => {
          const w = Math.max(1, swW || getSwWidth())
          const dir = swDir || (dx < 0 ? -1 : 1)
          const otherBase = dir < 0 ? (w + swGap) : (-w - swGap)
          try { card.style.transform = `translateX(${dx}px)` } catch (_) {}
          try { cardNext.style.transform = `translateX(${dx + otherBase}px)` } catch (_) {}
        }

        const resolveTarget = (dir) => {
          const pages = getPagesForChapter(state.chapterIndex)
          const cur = Math.max(0, Math.min(pages.length - 1, Number(state.pageIndex) || 0))
          let ch = state.chapterIndex
          let page = cur + (dir < 0 ? 1 : -1)
          let targetPages = pages
          if (page >= pages.length) {
            ch = Number(state.chapterIndex) + 1
            targetPages = getPagesForChapter(ch)
            page = 0
          } else if (page < 0) {
            ch = Number(state.chapterIndex) - 1
            targetPages = getPagesForChapter(ch)
            page = Math.max(0, (targetPages.length || 1) - 1)
          }
          const ok = targetPages && targetPages.length && page >= 0 && page < targetPages.length
          let kickerText = ''
          let titleText = ''
          let pctText = ''
          try {
            const len = (typeof chapterCount === 'function') ? chapterCount() : (Array.isArray(chapters) ? chapters.length : 0)
            const idx = Math.max(0, Number(ch) || 0) % Math.max(1, len)
            kickerText = `CH ${idx + 1}`
            titleText = (typeof getChapterTitle === 'function') ? getChapterTitle(idx) : (chapters[idx] ? chapters[idx].title : '')
            const denom = Math.max(1, (targetPages.length || 1) - 1)
            pctText = `${Math.round((Math.max(0, page) / denom) * 100)}%`
          } catch (_) {}
          return { ok, ch, page, text: ok ? (targetPages[page] || '') : '', kickerText, titleText, pctText }
        }

        const commitTarget = () => {
          if (!swHasTarget) return
          state.chapterIndex = swTargetCh
          state.pageIndex = swTargetPage
          const pages = getPagesForChapter(state.chapterIndex)
          para.textContent = pages[Math.max(0, Math.min(pages.length - 1, state.pageIndex))] || ''
          try { if (typeof paraNext !== 'undefined' && paraNext) paraNext.textContent = '' } catch (_) {}
          try {
            const len = (typeof chapterCount === 'function') ? chapterCount() : (Array.isArray(chapters) ? chapters.length : 0)
            const idx = Math.max(0, Number(state.chapterIndex) || 0) % Math.max(1, len)
            kicker.textContent = `CH ${idx + 1}`
            h1.textContent = (typeof getChapterTitle === 'function') ? getChapterTitle(idx) : (chapters[idx] ? chapters[idx].title : '')
            if (dChapter) dChapter.textContent = `CH ${idx + 1}`
            try { window.__readingDesiredChapterIndex = Number(state.chapterIndex) || 0 } catch (_) {}
          } catch (_) {}
          reader.scrollTop = 0
          const p = calcSimProgressFromPageIndex(state.chapterIndex, state.pageIndex)
          if (p !== null) state.progress = p
          applyProgress()
          queueSave()
          queueSaveReadingState()
          try { renderChapters() } catch (_) {}
          pokeUi()
        }

        on(reader, 'touchstart', (e) => {
          if (!state.simPage) return
          if (!e || !e.touches || e.touches.length !== 1) return
          const t = e.touches[0]
          swOn = true
          swSX = Number(t.clientX) || 0
          swSY = Number(t.clientY) || 0
          swDX = 0
          swDir = 0
          swW = Math.max(1, getSwWidth())
          swHasTarget = false
          try {
            card.style.transition = 'none'
            cardNext.style.transition = 'none'
            cardNext.style.opacity = '0'
            card.style.transform = 'translateX(0px)'
            cardNext.style.transform = `translateX(${swW + swGap}px)`
            if (typeof paraNext !== 'undefined' && paraNext) paraNext.textContent = ''
            if (typeof kickerNext !== 'undefined' && kickerNext) kickerNext.textContent = String(kicker.textContent || '')
            if (typeof h1Next !== 'undefined' && h1Next) h1Next.textContent = String(h1.textContent || '')
            if (typeof pctNext !== 'undefined' && pctNext) pctNext.textContent = String(pct.textContent || '')
          } catch (_) {}
        }, { passive: true })

        on(reader, 'touchmove', (e) => {
          if (!state.simPage) return
          if (!swOn) return
          if (!e || !e.touches || e.touches.length !== 1) return
          const t = e.touches[0]
          const x = Number(t.clientX) || 0
          const y = Number(t.clientY) || 0
          const dx = x - swSX
          const dy = y - swSY
          const ax = Math.abs(dx)
          const ay = Math.abs(dy)
          if (ay > ax + 10) return
          if (ax < 8) return
          if (e && typeof e.preventDefault === 'function') e.preventDefault()

          const dir = dx < 0 ? -1 : 1
          if (!swDir || swDir !== dir) {
            swDir = dir
            const r = resolveTarget(dir)
            swHasTarget = !!r.ok
            swTargetCh = r.ch
            swTargetPage = r.page
            try { cardNext.style.opacity = swHasTarget ? '1' : '0' } catch (_) {}
            try { if (typeof paraNext !== 'undefined' && paraNext) paraNext.textContent = r.text } catch (_) {}
            try { if (typeof kickerNext !== 'undefined' && kickerNext) kickerNext.textContent = String(r.kickerText || '') } catch (_) {}
            try { if (typeof h1Next !== 'undefined' && h1Next) h1Next.textContent = String(r.titleText || '') } catch (_) {}
            try { if (typeof pctNext !== 'undefined' && pctNext) pctNext.textContent = String(r.pctText || '') } catch (_) {}
          }
          const w = Math.max(1, swW || 1)
          let move = Math.max(-w, Math.min(w, dx))
          if (!swHasTarget) move = move * 0.28
          swDX = move
          setSwTransform(move)
        }, { passive: false })

        on(reader, 'touchend', (e) => {
          if (!state.simPage) { clearSw(); return }
          if (!swOn) return
          const w = Math.max(1, swW || getSwWidth())
          const t = (e && e.changedTouches && e.changedTouches[0]) ? e.changedTouches[0] : null
          const endX = Number((t && t.clientX) || (e && e.clientX) || 0)
          const endY = Number((t && t.clientY) || (e && e.clientY) || 0)
          const dx0 = endX - swSX
          const dy0 = endY - swSY
          const ax0 = Math.abs(dx0)
          const ay0 = Math.abs(dy0)
          if (swDir === 0 && ax0 < 14 && ay0 < 14) {
            try {
              const r = card.getBoundingClientRect()
              const rx = endX - Number(r.left || 0)
              const ww = Math.max(1, Number(r.width) || window.innerWidth || 1)
              if (rx < ww * 0.33) pageTurn(-1)
              else if (rx > ww * 0.67) pageTurn(1)
              else { openFromReaderTap(e) }
            } catch (_) {
              const ww2 = Math.max(1, window.innerWidth || 1)
              if (endX < ww2 * 0.33) pageTurn(-1)
              else if (endX > ww2 * 0.67) pageTurn(1)
              else { openFromReaderTap(e) }
            }
            clearSw()
            return
          }
          const ax = Math.abs(swDX)
          const ok = swHasTarget && ax > w * 0.22
          try {
            card.style.transition = 'transform 200ms ease'
            cardNext.style.transition = 'transform 200ms ease'
          } catch (_) {}
          if (ok) {
            const endDx = swDir < 0 ? (-w - swGap) : (w + swGap)
            setSwTransform(endDx)
            setTimeout(() => {
              commitTarget()
              clearSw()
            }, 210)
          } else {
            setSwTransform(0)
            setTimeout(() => { clearSw() }, 210)
          }
        }, { passive: true })
      } catch (_) {}

      playbtn.addEventListener('click', () => { try { applyMode(true) } catch (_) {} })

      const startApp = () => {
        loadState()
        try { buildSoundMenu() } catch (_) {}
        try { syncSoundUi() } catch (_) {}
        try {
          let bookId = ''
          let qCh = null
          let qProg = null
          try {
            if (typeof URLSearchParams !== 'undefined') {
              const q = new URLSearchParams(location.search)
              bookId = q.get('book') || q.get('bookId') || ''
              const chRaw = q.get('ch')
              const prRaw = q.get('prog')
              if (chRaw !== null && chRaw !== undefined && chRaw !== '') {
                const n = Number(chRaw)
                if (Number.isFinite(n)) qCh = Math.max(0, Math.floor(n))
              }
              if (prRaw !== null && prRaw !== undefined && prRaw !== '') {
                const n2 = Number(prRaw)
                if (Number.isFinite(n2)) qProg = clamp01(n2)
              }
            }
          } catch (_) {}
          bookId = String(bookId || '').slice(0, 16)
          if (bookId && qCh !== null) {
            state.chapterIndex = qCh
            if (qProg !== null) state.progress = qProg
            try { window.__readingDesiredChapterIndex = Number(state.chapterIndex) || 0 } catch (_) {}
          } else {
            if (bookId && window.FlowReadingStorage && typeof window.FlowReadingStorage.loadBookState === 'function') {
              window.FlowReadingStorage.loadBookState(bookId)
            }
          }
          if (bookId && qCh === null && window.FlowBooks && typeof window.FlowBooks.loadReadingState === 'function') {
            Promise.resolve().then(async () => {
              try {
                const rs = await window.FlowBooks.loadReadingState(bookId)
                if (!rs) return
                state.chapterIndex = Math.max(0, Number(rs.chapterIndex) || 0)
                state.pageIndex = Math.max(0, Number(rs.pageIndex) || 0)
                state.progress = clamp01(rs.progress)
                try { window.__readingDesiredChapterIndex = Number(state.chapterIndex) || 0 } catch (_) {}
                try { renderChapter({ keepProgress: true }); renderChapters(); applyReadingMode(); applyProgress() } catch (_) {}
              } catch (_) {}
            })
          }
        } catch (_) {}
        try {
          const q = new URLSearchParams(location.search)
          const sim = q.get('sim')
          const flip = q.get('flip')
          if (sim === '1') { state.simPage = true; state.flipMode = false }
          else if (flip === '1') { state.flipMode = true; state.simPage = false }
          else { state.flipMode = true; state.simPage = false }
        } catch (_) {}
        updateThemeCards()
        applyMoreActive()
        applyReadingMode()
        applyFont()
        applyTypography()
        applyBlur()
        applyGlassOpacity()
        try { applyDeviceToggles() } catch (_) {}
        valNoise.textContent = String(Math.round(clamp01(state.noise) * 100))
        noise.value = String(Math.round(clamp01(state.noise) * 100))
        try { window.__readingDesiredChapterIndex = Number(state.chapterIndex) || 0 } catch (_) {}
        renderChapter({ keepProgress: true })
        renderChapters()
        applyMode()
        try { applyAudio() } catch (_) {}
        setTimeout(() => setUiActive(false), 60)

        const unlockOnce = () => {
          if (!videoBlocked) return
          try { applyMode(true) } catch (_) {}
        }
        on(document, 'touchstart', unlockOnce, { passive: true, capture: true })
      }

      window.ReadingApp = {
        onBookLoaded: () => {
          try { renderChapter({ keepProgress: true }); renderChapters(); applyReadingMode(); applyProgress(); tryApplyPendingLocate() } catch (_) {}
        },
        onBookTextReady: () => {
          try { if (window.FlowPaginate && typeof window.FlowPaginate.clearCache === 'function') window.FlowPaginate.clearCache() } catch (_) {}
          try { renderChapter({ keepProgress: true }); renderChapters(); applyReadingMode(); applyProgress(); tryApplyPendingLocate() } catch (_) {}
        },
      }

      startApp()
      if (window.FlowBooks && typeof window.FlowBooks.bootstrap === 'function') {
        try { window.FlowBooks.bootstrap(() => { try { window.ReadingApp && window.ReadingApp.onBookLoaded && window.ReadingApp.onBookLoaded() } catch (_) {} }) } catch (_) {}
      }

      try {
        document.addEventListener('plusready', () => {
          try { loadState() } catch (_) {}
          try { applyFont() } catch (_) {}
          try { applyTypography() } catch (_) {}
          try { applyBlur() } catch (_) {}
          try { applyGlassOpacity() } catch (_) {}
          try {
            valNoise.textContent = String(Math.round(clamp01(state.noise) * 100))
            noise.value = String(Math.round(clamp01(state.noise) * 100))
          } catch (_) {}
        }, { once: true })
      } catch (_) {}

      try {
        const flush = () => {
          try { stopSound() } catch (_) {}
          try { flushSaveReadingState() } catch (_) {}
          try { if (window.FlowReadingStorage && typeof window.FlowReadingStorage.flushSave === 'function') window.FlowReadingStorage.flushSave() } catch (_) {}
        }
        on(window, 'pagehide', flush)
        on(window, 'beforeunload', flush)
        on(window, 'unload', flush)
        on(document, 'visibilitychange', () => { if (document.visibilityState === 'hidden') flush() })
        if (window.plus && plus.key && typeof plus.key.addEventListener === 'function') {
          plus.key.addEventListener('backbutton', () => { flush() }, false)
        }
        if (window.plus && plus.webview && typeof plus.webview.currentWebview === 'function') {
          const wv = plus.webview.currentWebview()
          if (wv && typeof wv.addEventListener === 'function') {
            wv.addEventListener('hide', () => { flush() }, false)
            wv.addEventListener('close', () => { flush() }, false)
          }
        }
      } catch (_) {}

      try {
        setInterval(() => {
          try {
            if (!window.FlowReadingStorage) return
            const dirtyAt = (typeof window.FlowReadingStorage.getDirtyAt === 'function') ? Number(window.FlowReadingStorage.getDirtyAt() || 0) : 0
            if (!dirtyAt) return
            if (Date.now() - dirtyAt < 1200) return
            if (typeof window.FlowReadingStorage.flushSave === 'function') window.FlowReadingStorage.flushSave()
          } catch (_) {}
        }, 2600)
      } catch (_) {}
