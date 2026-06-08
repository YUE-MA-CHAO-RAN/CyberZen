      let measureEl = null
      const getMeasureEl = () => {
        if (measureEl) return measureEl
        const el = document.createElement('div')
        el.style.position = 'fixed'
        el.style.left = '-9999px'
        el.style.top = '-9999px'
        el.style.visibility = 'hidden'
        el.style.pointerEvents = 'none'
        el.style.whiteSpace = 'pre-wrap'
        el.style.wordBreak = 'break-word'
        el.style.padding = '0'
        el.style.margin = '0'
        document.body.appendChild(el)
        measureEl = el
        return el
      }

      const paginateText = (text) => {
        const full = String(text || '')
        const w = Math.max(1, para.clientWidth || reader.clientWidth || 1)
        const h = Math.max(1, reader.clientHeight || 1)
        const el = getMeasureEl()
        el.className = para.className
        el.style.fontSize = para.style.fontSize || ''
        el.style.lineHeight = para.style.lineHeight || ''
        el.style.width = `${w}px`
        const fits = (s) => { el.textContent = s; return el.scrollHeight <= h }
        const pages = []
        let i = 0
        while (i < full.length) {
          let lo = i + 1
          let hi = full.length
          let best = i + 1
          while (lo <= hi) {
            const mid = (lo + hi) >> 1
            const sub = full.slice(i, mid)
            if (fits(sub)) { best = mid; lo = mid + 1 } else { hi = mid - 1 }
          }
          if (best <= i) best = i + 1
          pages.push(full.slice(i, best))
          i = best
        }
        return pages.length ? pages : ['']
      }

      const pageCache = new Map()
      const PAGE_CACHE_MAX = 80
      const pageKey = () => `${state.font}|${state.fontSize}|${state.lineHeight}|${Math.round(para.clientWidth || 0)}|${Math.round(reader.clientHeight || 0)}`
      const getPagesForChapter = (index) => {
        const len = (typeof chapterCount === 'function') ? chapterCount() : (Array.isArray(chapters) ? chapters.length : 0)
        const idx = Math.max(0, Number(index) || 0) % Math.max(1, len)
        const key = `${idx}|${pageKey()}`
        const hit = pageCache.get(key)
        if (hit) return hit
        const txt = (typeof getChapterText === 'function') ? getChapterText(idx) : (chapters[idx] ? chapters[idx].text : '')
        const pages = paginateText(txt)
        pageCache.set(key, pages)
        if (pageCache.size > PAGE_CACHE_MAX) {
          try {
            const firstKey = pageCache.keys().next().value
            if (firstKey !== undefined) pageCache.delete(firstKey)
          } catch (_) {}
        }
        return pages
      }

      try { window.FlowPaginate = { clearCache: () => { try { pageCache.clear() } catch (_) {} } } } catch (_) {}
