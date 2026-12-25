      const FlowTxtIndexer = (() => {
        const normNewlines = (s) => String(s || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n')
        const trimLine = (s) => String(s || '').replace(/^\s+|\s+$/g, '')
        const cleanLine = (s) => {
          let t = String(s || '')
          t = t.replace(/^\uFEFF+/, '')
          t = t.replace(/[\u200B-\u200D\u2060\uFEFF]/g, '')
          t = t.replace(/<[^>]*>/g, ' ')
          t = t.replace(/&nbsp;?/gi, ' ')
          t = t.replace(/&[a-zA-Z]+;|&#\d+;|&#x[0-9a-fA-F]+;/g, ' ')
          t = t.replace(/\s+/g, ' ')
          t = trimLine(t)
          return t
        }
        const normTitle = (s) => {
          let t = trimLine(s)
          t = t.replace(/[：:—\-~·.。…]+$/g, '')
          t = t.replace(/\s+/g, ' ')
          t = t.replace(/第\s+/g, '第').replace(/\s+(章|回|卷|部|篇|辑|节)\b/g, '$1')
          return t
        }
        const punctRatio = (s) => {
          const str = String(s || '')
          if (!str) return 0
          const m = str.match(/[，。！？、；：,.!?;:]/g)
          const p = m ? m.length : 0
          return p / Math.max(1, str.length)
        }
        const hasEndPunct = (s) => /[。！？?!；;]\s*$/.test(String(s || ''))
        const hasMidPunct = (s) => /[，,、；;]\s*/.test(String(s || ''))
        const hasQuotePunct = (s) => /[“”"'\u2018\u2019]/.test(String(s || ''))
        const hasBookPunct = (s) => /[《》〈〉]/.test(String(s || ''))
        const isHeaderish = (s) => {
          const t = String(s || '')
          if (!t) return false
          if (hasEndPunct(t)) return false
          if (hasMidPunct(t)) return false
          if (hasQuotePunct(t)) return false
          if (hasBookPunct(t)) return false
          return true
        }

        const reVolume1 = /^\s*(第\s*[零一二三四五六七八九十百千万两0-9]+\s*(卷|部|篇|辑))\s*(.{0,30})\s*$/
        const reVolume2 = /^\s*(卷\s*[零一二三四五六七八九十百千万两0-9]+)\s*(.{0,30})\s*$/i
        const reChapterWithDi = /^\s*(第\s*[零一二三四五六七八九十百千万两0-9]+\s*(章|回))(\s*)(.{0,30})\s*$/
        const reChapterNoDi = /^\s*(([0-9]{1,4}|[零一二三四五六七八九十百两]{1,8})\s*(章|回))(?![零一二三四五六七八九十百千万两0-9])(\s*)(.{0,30})\s*$/
        const reChapter2 = /^\s*(chapter\s*\d+)\b\s*(.{0,30})\s*$/i
        const reSection1 = /^\s*(第\s*[零一二三四五六七八九十百千万两0-9]+\s*节)\s*(.{0,30})\s*$/
        const reSection2 = /^\s*(\d{1,4}\s*[\.\、]\s*)(.{1,30})\s*$/
        const reSpecial = /^\s*(序章|序|楔子|引子|前言|后记|尾声|终章|番外|外传)\s*(.{0,20})\s*$/

        const isSpecialHeader = (line) => {
          if (!reSpecial.test(line)) return false
          if (line.length > 24) return false
          return isHeaderish(line)
        }

        const isNumSectionHeader = (line) => {
          const m = reSection2.exec(line)
          if (!m) return false
          const t = String(m[2] || '')
          if (t.length > 18) return false
          if (punctRatio(t) > 0.16) return false
          return isHeaderish(t)
        }

        const isChapterHeader = (line) => {
          const t = String(line || '')
          if (!t) return false
          if (hasEndPunct(t)) return false
          return true
        }

        const isStrongChapterHeader = (line) => {
          const t = String(line || '')
          if (!t) return false
          const m1 = reChapterWithDi.exec(t)
          const m2 = m1 ? null : reChapterNoDi.exec(t)
          const m = m1 || m2
          if (!m) return false
          const gap = String(m1 ? m[3] : m[4] || '')
          const tail = String(m1 ? m[4] : m[5] || '')
          if (!tail) return true
          // A visible gap after "第X章/第X回" is the strongest signal that the rest
          // is the title, even if the title itself contains punctuation.
          if (gap) return true
          if (hasMidPunct(tail) || hasQuotePunct(tail)) return false
          if (hasEndPunct(tail)) return false
          return true
        }

        const reLooseChapter = /^\s*([0-9]{1,4}|[零一二三四五六七八九十百千万两]{1,12})\s*(章|回)(\s+)(.{1,40})\s*$/
        const isLooseChapterHeader = (line) => {
          const t = String(line || '')
          if (!t) return false
          const m = reLooseChapter.exec(t)
          if (!m) return false
          const tail = String(m[4] || '')
          if (!tail) return false
          return true
        }

        const getChapterUnit = (line) => {
          const t = String(line || '')
          if (!t) return ''
          const m1 = reChapterWithDi.exec(t)
          if (m1) return String(m1[2] || '')
          const m2 = reChapterNoDi.exec(t)
          if (m2) return String(m2[3] || '')
          if (reChapter2.test(t)) return 'chapter_en'
          if (reSpecial.test(t)) return 'special'
          return ''
        }

        const inferDominantChapterUnit = (items) => {
          const counts = { '章': 0, '回': 0 }
          for (let i = 0; i < items.length; i++) {
            const it = items[i] || {}
            if (it.level !== 2) continue
            const unit = String(it.unit || '')
            if (unit === '章' || unit === '回') counts[unit]++
          }
          const total = counts['章'] + counts['回']
          if (total < 30) return ''
          const dominant = counts['章'] >= counts['回'] ? '章' : '回'
          const other = dominant === '章' ? counts['回'] : counts['章']
          const domCount = counts[dominant]
          if (domCount < 20) return ''
          if (other > 10) return ''
          if (domCount / Math.max(1, total) < 0.9) return ''
          if (domCount < Math.max(20, other * 8)) return ''
          return dominant
        }

        const detect = (line, enableNumSection) => {
          if (!line) return null
          if (line.length > 60) return null
          if (!enableNumSection && /^\s*\d{1,4}\s*[\.\．、。)\）]/.test(line)) return null
          const pr = punctRatio(line)
          const specialHit = isSpecialHeader(line)
          if (pr > 0.22 && !specialHit) return null
          if (reVolume1.test(line) || reVolume2.test(line)) return { level: 1 }
          if (isLooseChapterHeader(line)) return { level: 2 }
          if (reChapterWithDi.test(line) || reChapterNoDi.test(line) || reChapter2.test(line) || specialHit) {
            if (!specialHit && reChapter2.test(line) && !isChapterHeader(line)) return null
            if (!specialHit && (reChapterWithDi.test(line) || reChapterNoDi.test(line)) && !isStrongChapterHeader(line)) return null
            return { level: 2 }
          }
          if (reSection1.test(line)) return { level: 3 }
          if (enableNumSection && isNumSectionHeader(line)) return { level: 3 }
          return null
        }

        const debugLine = (raw, opts = {}) => {
          const cleaned = cleanLine(raw)
          const enableNumSection = opts.enableNumSection === true
          const specialHit = isSpecialHeader(cleaned)
          const info = {
            raw: String(raw || ''),
            cleaned,
            pr: punctRatio(cleaned),
            chapterUnit: getChapterUnit(cleaned),
            reVolume1: reVolume1.test(cleaned),
            reVolume2: reVolume2.test(cleaned),
            reLooseChapter: isLooseChapterHeader(cleaned),
            reChapterWithDi: reChapterWithDi.test(cleaned),
            reChapterNoDi: reChapterNoDi.test(cleaned),
            reChapter2: reChapter2.test(cleaned),
            reSection1: reSection1.test(cleaned),
            reSection2: enableNumSection ? isNumSectionHeader(cleaned) : false,
            reSpecial: specialHit,
          }
          const hit = detect(cleaned, enableNumSection)
          info.level = hit ? hit.level : 0
          return info
        }

        const debugScan = (rawText, opts = {}) => {
          const text = normNewlines(rawText)
          const lines = text.split('\n')
          const out = []
          const limit = Math.max(0, Math.min(2000, Number(opts.limit || 600) || 600))
          for (let i = 0; i < Math.min(lines.length, limit); i++) {
            const d = debugLine(lines[i], opts)
            if (!d.cleaned) continue
            const maybe = d.reVolume1 || d.reVolume2 || d.reLooseChapter || d.reChapterWithDi || d.reChapterNoDi || d.reChapter2 || d.reSection1 || d.reSection2 || d.reSpecial
            const keyword = /章|回|卷|节|序|楔子|后记|尾声|终章|番外/i.test(d.cleaned)
            const weird = /�/.test(d.cleaned)
            if (maybe || keyword || weird) out.push({ i, ...d })
          }
          return { version: 'v6', count: out.length, lines: out }
        }

        const buildIndex = (rawText, opts = {}) => {
          const text = normNewlines(rawText)
          const lines = text.split('\n')
          const lineStart = new Array(lines.length)
          let off = 0
          for (let i = 0; i < lines.length; i++) {
            lineStart[i] = off
            off += lines[i].length + (i === lines.length - 1 ? 0 : 1)
          }

          const items = []
          let prevKey = ''
          let prevOff = -999999
          let sawChapter = false
          for (let i = 0; i < lines.length; i++) {
            const raw = lines[i]
            const t = cleanLine(raw)
            if (!t) continue
            const hit = detect(t, !!sawChapter && opts.enableNumSection === true)
            if (!hit) continue
            const key = normTitle(t)
            const o = lineStart[i]
            if (hit.level === 2) sawChapter = true
            items.push({ level: hit.level, unit: getChapterUnit(t), title: t, title_key: key, title_line: o, line_index: i })
          }

          const dominantUnit = inferDominantChapterUnit(items)
          const filtered = []
          for (let i = 0; i < items.length; i++) {
            const it = items[i]
            if (dominantUnit && it && it.level === 2) {
              const unit = String(it.unit || '')
              if ((unit === '章' || unit === '回') && unit !== dominantUnit) continue
            }
            const key = it.title_key
            const o = it.title_line
            if (key && key === prevKey && (o - prevOff) < 2000) continue
            prevKey = key
            prevOff = o
            filtered.push(it)
          }

          if (!filtered.length) {
            return { text, chapters: [{ level: 2, title: '正文', title_key: '正文', start_offset: 0, end_offset: text.length }] }
          }

          const chapters = []
          for (let ci = 0; ci < filtered.length; ci++) {
            const it = filtered[ci]
            const nextTitleLine = (ci + 1 < filtered.length) ? filtered[ci + 1].title_line : text.length
            let start = it.title_line
            const li = it.line_index
            let j = li + 1
            let contentStart = (li < lines.length - 1) ? (lineStart[li] + lines[li].length + 1) : (lineStart[li] + lines[li].length)
            while (j < lines.length) {
              const tt = trimLine(lines[j])
              if (tt) break
              contentStart = (j < lines.length - 1) ? (lineStart[j] + lines[j].length + 1) : (lineStart[j] + lines[j].length)
              j++
            }
            start = Math.min(Math.max(0, contentStart), text.length)
            const end = Math.min(Math.max(start, nextTitleLine), text.length)
            chapters.push({
              level: it.level,
              title: it.title,
              title_key: it.title_key,
              start_offset: start,
              end_offset: end,
            })
          }
          return { text, chapters }
        }

        return { normNewlines, normTitle, buildIndex, cleanLine, debugLine, debugScan, version: 'v6' }
      })()

      try { window.FlowTxtIndexer = FlowTxtIndexer } catch (_) {}
