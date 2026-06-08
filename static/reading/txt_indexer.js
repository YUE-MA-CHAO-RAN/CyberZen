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

        const reVolume1 = /^\s*(第\s*[零一二三四五六七八九十百千万两0-9]+\s*(卷|部|篇|辑))\s*(.{0,30})\s*$/
        const reVolume2 = /^\s*(卷\s*[零一二三四五六七八九十百千万两0-9]+)\s*(.{0,30})\s*$/i
        const reChapterWithDi = /^\s*(第\s*[零一二三四五六七八九十百千万两0-9]+\s*(章|回))\s*(.{0,30})\s*$/
        const reChapterNoDi = /^\s*([0-9]{1,4}|[零一二三四五六七八九十百两]{1,8})\s*(章|回)(?![零一二三四五六七八九十百千万两0-9])\s*(.{0,30})\s*$/
        const reChapter2 = /^\s*(chapter\s*\d+)\b\s*(.{0,30})\s*$/i
        const reSection1 = /^\s*(第\s*[零一二三四五六七八九十百千万两0-9]+\s*节)\s*(.{0,30})\s*$/
        const reSection2 = /^\s*(\d{1,4}\s*[\.\、]\s*)(.{1,30})\s*$/
        const reSpecial = /^\s*(序章|序|楔子|引子|前言|后记|尾声|终章|番外|外传)\s*(.{0,20})\s*$/

        const detect = (line, enableNumSection) => {
          if (!line) return null
          if (line.length > 60) return null
          const pr = punctRatio(line)
          if (pr > 0.22 && !reSpecial.test(line)) return null
          if (reVolume1.test(line) || reVolume2.test(line)) return { level: 1 }
          if (reChapterWithDi.test(line) || reChapterNoDi.test(line) || reChapter2.test(line) || reSpecial.test(line)) return { level: 2 }
          if (reSection1.test(line)) return { level: 3 }
          if (enableNumSection && reSection2.test(line)) return { level: 3 }
          return null
        }

        const debugLine = (raw, opts = {}) => {
          const cleaned = cleanLine(raw)
          const enableNumSection = opts.enableNumSection === true
          const info = {
            raw: String(raw || ''),
            cleaned,
            pr: punctRatio(cleaned),
            reVolume1: reVolume1.test(cleaned),
            reVolume2: reVolume2.test(cleaned),
            reChapterWithDi: reChapterWithDi.test(cleaned),
            reChapterNoDi: reChapterNoDi.test(cleaned),
            reChapter2: reChapter2.test(cleaned),
            reSection1: reSection1.test(cleaned),
            reSection2: enableNumSection ? reSection2.test(cleaned) : false,
            reSpecial: reSpecial.test(cleaned),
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
            const maybe = d.reVolume1 || d.reVolume2 || d.reChapterWithDi || d.reChapterNoDi || d.reChapter2 || d.reSection1 || d.reSection2 || d.reSpecial
            const keyword = /章|回|卷|节|序|楔子|后记|尾声|终章|番外/i.test(d.cleaned)
            const weird = /�/.test(d.cleaned)
            if (maybe || keyword || weird) out.push({ i, ...d })
          }
          return { version: 'v2', count: out.length, lines: out }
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
            if (key && key === prevKey && (o - prevOff) < 2000) continue
            prevKey = key
            prevOff = o
            if (hit.level === 2) sawChapter = true
            items.push({ level: hit.level, title: t, title_key: key, title_line: o, line_index: i })
          }

          if (!items.length) {
            return { text, chapters: [{ level: 2, title: '正文', title_key: '正文', start_offset: 0, end_offset: text.length }] }
          }

          const chapters = []
          for (let ci = 0; ci < items.length; ci++) {
            const it = items[ci]
            const nextTitleLine = (ci + 1 < items.length) ? items[ci + 1].title_line : text.length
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

        return { normNewlines, normTitle, buildIndex, cleanLine, debugLine, debugScan, version: 'v2' }
      })()

      try { window.FlowTxtIndexer = FlowTxtIndexer } catch (_) {}
