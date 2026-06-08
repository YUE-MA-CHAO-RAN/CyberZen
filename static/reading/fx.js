      const fxLastFreq = [-1, -1, -1, -1, -1]
      const fxLastFreqY = [-1, -1, -1, -1, -1]
      const fxLastScale = [-1, -1, -1, -1, -1]
      const fxLastBlur = [-1, -1, -1, -1, -1]
      const setFxParams = (idx, freq, scale, blur) => {
        const t = fxTurbs[idx]
        const d = fxDisps[idx]
        const b = fxBlurs[idx]
        const fx = Math.max(0.0001, Number(freq) || 0)
        const fy = Math.max(0.001, fx * 2.1)
        const fqx = Math.round(fx * 1200) / 1200
        const fqy = Math.round(fy * 1200) / 1200
        const sc = Math.round(Math.max(0, Number(scale) || 0) * 6) / 6
        const bl = Math.round(Math.max(0, Number(blur) || 0) * 50) / 50
        if (fqx !== fxLastFreq[idx] || fqy !== fxLastFreqY[idx]) {
          fxLastFreq[idx] = fqx
          fxLastFreqY[idx] = fqy
          try { if (t) t.setAttribute('baseFrequency', `${fqx} ${fqy}`) } catch (_) {}
        }
        if (sc !== fxLastScale[idx]) {
          fxLastScale[idx] = sc
          try { if (d) d.setAttribute('scale', String(sc)) } catch (_) {}
        }
        if (bl !== fxLastBlur[idx]) {
          fxLastBlur[idx] = bl
          try { if (b) b.setAttribute('stdDeviation', String(bl)) } catch (_) {}
        }
      }

      const playTextSvgFx = (oldText, newText, done) => {
        if (fxRunning) { try { done && done() } catch (_) {} ; return }
        const dbg = new URLSearchParams(location.search).get('fxdebug') === '1'
        if (!fxTexts[0] || !fxTexts[1] || !fxTexts[2] || !fxTexts[3] || !fxTexts[4] || !fxTurbs[0] || !fxTurbs[4] || !fxDisps[0] || !fxDisps[4] || !fxBlurs[0] || !fxBlurs[4]) {
          try { if (dbg) console.log('[fx] fallback', { fxTexts: fxTexts.map(Boolean), fxTurb0: !!fxTurbs[0], fxDisp0: !!fxDisps[0], fxBlur0: !!fxBlurs[0] }) } catch (_) {}
          const prevOverflow = reader.style.overflow
          reader.style.overflow = 'hidden'
          para.style.opacity = '0'
          setTimeout(() => {
            para.style.opacity = '1'
            reader.style.overflow = prevOverflow || 'auto'
            try { done && done() } catch (_) {}
          }, 260)
          return
        }
        fxRunning = true
        const prevOverflow = reader.style.overflow
        reader.style.overflow = 'hidden'
        para.style.opacity = '0'
        const layers = fxTexts
        const L = layers.length
        const mid = (L - 1) / 2
        try { if (dbg) console.log('[fx] start') } catch (_) {}
        try { if (dbg) console.log('[fx] para->0') } catch (_) {}
        const old = String(oldText || '')
        for (let i = 0; i < L; i++) layers[i].textContent = old
        const spStyle = getComputedStyle(para)
        const ashEnabled = new URLSearchParams(location.search).get('ash') !== '0'
        const lowFx = FX_PERF_LOW || new URLSearchParams(location.search).get('fxlow') === '1'
        for (let i = 0; i < L; i++) layers[i].style.display = (lowFx && (i === 1 || i === 3)) ? 'none' : ''
        for (let i = 0; i < L; i++) {
          try { if (fxTurbs[i]) fxTurbs[i].setAttribute('numOctaves', lowFx ? '1' : '2') } catch (_) {}
        }
        const ashCanvas = fxAsh
        const ashCtx = ashCanvas && typeof ashCanvas.getContext === 'function' ? ashCanvas.getContext('2d') : null
        const ashParticles = []
        const ashDpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1))
        let ashInited = false
        const initAsh = () => {
          if (ashInited) return
          if (!ashEnabled || !ashCtx || !ashCanvas) return
          ashInited = true
          ashParticles.length = 0
          const host = para.parentElement
          const w = Math.max(1, Math.round((host ? host.clientWidth : reader.clientWidth) || 1))
          const h = Math.max(1, Math.round((host ? host.clientHeight : reader.clientHeight) || 1))
          ashCanvas.width = Math.round(w * ashDpr)
          ashCanvas.height = Math.round(h * ashDpr)
          ashCanvas.style.opacity = '1'
          ashCtx.setTransform(ashDpr, 0, 0, ashDpr, 0, 0)
          ashCtx.clearRect(0, 0, w, h)

          const s = 0.36
          const ow = Math.max(1, Math.floor(w * s))
          const oh = Math.max(1, Math.floor(h * s))
          if (!ashOff) ashOff = document.createElement('canvas')
          ashOff.width = ow
          ashOff.height = oh
          if (!ashOc) ashOc = ashOff.getContext('2d', { willReadFrequently: true })
          const oc = ashOc
          if (!oc) return
          oc.setTransform(1, 0, 0, 1, 0, 0)
          oc.clearRect(0, 0, ow, oh)
          const fs = Math.max(10, parseFloat(spStyle.fontSize) || 15)
          const lh = (() => {
            const raw = spStyle.lineHeight
            const n = parseFloat(raw)
            if (raw && raw.endsWith('px') && Number.isFinite(n)) return n
            if (Number.isFinite(n) && n > 1 && n < 4) return n * fs
            return fs * 1.8
          })()
          const font = `${spStyle.fontWeight || '400'} ${Math.round(fs * s)}px ${spStyle.fontFamily || ''}`
          oc.font = font
          oc.textBaseline = 'alphabetic'
          oc.fillStyle = '#fff'
          const maxW = ow
          const lhS = lh * s
          const paras = old.split('\n')
          const lines = []
          for (let pi = 0; pi < paras.length; pi++) {
            const seg = paras[pi]
            if (!seg) { lines.push(''); continue }
            let cur = ''
            for (let ci = 0; ci < seg.length; ci++) {
              const ch = seg[ci]
              const nx = cur + ch
              if (oc.measureText(nx).width <= maxW) { cur = nx; continue }
              if (cur) lines.push(cur)
              cur = ch
            }
            if (cur) lines.push(cur)
          }
          let y = Math.max(1, Math.round(fs * s))
          for (let i = 0; i < lines.length; i++) {
            if (y > oh) break
            const line = lines[i]
            if (line) oc.fillText(line, 0, y)
            y += lhS
          }

          const img = oc.getImageData(0, 0, ow, oh).data
          const alphaAt = (x, y) => img[(y * ow + x) * 4 + 3]
          const isEdge = (x, y) => {
            if (x <= 0 || y <= 0 || x >= ow - 1 || y >= oh - 1) return false
            const a = alphaAt(x, y)
            if (a < 110) return false
            return alphaAt(x - 1, y) < 25 || alphaAt(x + 1, y) < 25 || alphaAt(x, y - 1) < 25 || alphaAt(x, y + 1) < 25
          }

          const maxAsh = lowFx ? 18 : 26
          let made = 0
          let tries = 0
          const maxTries = 2200
          while (made < maxAsh && tries < maxTries) {
            tries++
            const xx = 1 + ((Math.random() * (ow - 2)) | 0)
            const yy = 1 + ((Math.random() * (oh - 2)) | 0)
            if (!isEdge(xx, yy)) continue
            const x = xx / s
            const y0 = yy / s
            const up = rand(32, 40)
            const life = rand(360, 520)
            ashParticles.push({
              x,
              y: y0,
              vx: rand(-5.0, 5.0) * 0.55,
              vy: -up,
              r: rand(0.7, 1.35),
              a: rand(0.16, 0.32),
              age: 0,
              life,
              start: rand(0, 120),
            })
            made++
          }
        }
        const drawAsh = (dt, t01, tail, rise) => {
          if (!ashEnabled || !ashCtx || !ashCanvas || !ashParticles.length) return
          const host = para.parentElement
          const w = Math.max(1, Math.round((host ? host.clientWidth : reader.clientWidth) || 1))
          const h = Math.max(1, Math.round((host ? host.clientHeight : reader.clientHeight) || 1))
          ashCtx.clearRect(0, 0, w, h)
          const fade = Math.max(0, Math.min(1, (1 - tail) * 0.92))
          if (fade <= 0.001) return
          const softIn = Math.max(0, Math.min(1, (t01 - 0.02) / 0.18))
          const alphaMul = fade * softIn
          if (alphaMul <= 0.001) return
          const ss = (x) => x * x * (3 - 2 * x)
          for (let i = 0; i < ashParticles.length; i++) {
            const p = ashParticles[i]
            p.start -= dt
            if (p.start > 0) continue
            p.age += dt
            if (p.age >= p.life) continue
            const u = ss(Math.max(0, Math.min(1, p.age / p.life)))
            p.x += (p.vx + 0.18 * rise) * (dt / 1000)
            p.y += (p.vy - 10 * rise) * (dt / 1000)
            if (p.y < -8 || p.y > h + 8) continue
            const a = p.a * (1 - u) * alphaMul
            if (a <= 0.002) continue
            ashCtx.globalAlpha = a
            ashCtx.fillStyle = 'rgba(226,226,232,1)'
            ashCtx.beginPath()
            ashCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
            ashCtx.fill()
          }
        }

        const dbgColors = ['rgba(0,219,233,.95)', 'rgba(226,226,232,.92)', 'rgba(224,138,60,.95)', 'rgba(34,197,94,.95)', 'rgba(168,85,247,.95)']
        for (let i = 0; i < L; i++) {
          layers[i].style.color = dbg ? (dbgColors[i] || 'rgba(226,226,232,.92)') : ''
          layers[i].style.opacity = '1'
        }

        const t0 = performance.now()
        let lastNow = t0
        let lastFilterNow = t0 - 999
        const dur = Math.max(520, Number(new URLSearchParams(location.search).get('fxdur')) || 780)
        let switched = false
        const xSpread = 2.8
        const baseAlpha = lowFx ? [0.50, 0.0, 1.0, 0.0, 0.50] : [0.42, 0.70, 1.0, 0.70, 0.42]
        const outDelayBase = [0.00, 0.05, 0.01, 0.08, 0.03]
        const inDelayBase = [0.00, 0.03, 0.06, 0.03, 0.00]
        const outSpeedBase = [1.55, 1.45, 1.65, 1.35, 1.50]
        const inSpeedBase = [1.50, 1.30, 1.05, 1.30, 1.50]
        const outSpeed = outSpeedBase.map((s) => s * rand(0.94, 1.08))
        const inSpeed = inSpeedBase.map((s) => s * rand(0.95, 1.06))
        const outDelay = outDelayBase.map((d) => Math.max(0, Math.min(0.18, d + rand(-0.018, 0.022))))
        const inDelay = inDelayBase.map((d) => Math.max(0, Math.min(0.15, d + rand(-0.016, 0.020))))
        const riseBase = [0.92, 1.02, 0.98, 1.06, 1.00]
        const rise = riseBase.map((r) => r * rand(0.96, 1.05))
        const scaleMax = lowFx ? [11, 0, 13, 0, 12] : [16, 18, 14, 20, 17]
        const blurMax = lowFx ? [0.62, 0, 0.58, 0, 0.60] : [0.78, 0.92, 0.70, 1.00, 0.84]
        const smoothstep = (x) => x * x * (3 - 2 * x)
        const splitOutEnd = 0.66
        const tailStart = 0.84

        const draw = (now) => {
          const dt = Math.max(0, Math.min(48, now - lastNow))
          lastNow = now
          const t = Math.max(0, Math.min(1, (now - t0) / dur))
          const filterEvery = lowFx ? 50 : 34
          const doFilter = (now - lastFilterNow) >= filterEvery || t === 0 || t === 1
          if (doFilter) lastFilterNow = now
          const tail = smoothstep(Math.max(0, Math.min(1, (t - tailStart) / (1 - tailStart))))
          const layerFade = 1 - 0.94 * tail
          if (tail > 0) para.style.opacity = String(tail)
          if (t < 0.03) initAsh()
          if (t < splitOutEnd) {
            const p = easeOutCubic(t / splitOutEnd)
            const split = easeOutCubic(Math.min(1, t / 0.18))
            const xs = xSpread * split
            for (let i = 0; i < L; i++) {
              if (lowFx && (i === 1 || i === 3)) continue
              const pi = Math.max(0, Math.min(1, (p - outDelay[i]) * outSpeed[i]))
              const si = smoothstep(pi)
              const oi = baseAlpha[i] * (1 - si) * layerFade
              const rx = (i - mid) * xs
              const y = -15.0 * si * rise[i]
              layers[i].style.opacity = String(oi)
              layers[i].style.transform = `translate3d(${rx}px, ${(y - (1.05 * Math.abs(i - mid) * split))}px, 0)`
              const sc = scaleMax[i] * si
              const bl = blurMax[i] * si
              if (doFilter) setFxParams(i, 0.010 + 0.015 * si, sc, bl)
            }
            drawAsh(dt, t, tail, split)
          } else {
            if (!switched) {
              switched = true
              const nw = String(newText || '')
              for (let i = 0; i < L; i++) layers[i].textContent = nw
              para.textContent = nw
            }
            const q = Math.max(0, Math.min(1, (t - splitOutEnd) / (1 - splitOutEnd)))
            const p = easeInOutCubic(q)
            const haze = smoothstep(Math.max(0, Math.min(1, q / 0.26)))
            const clearK = smoothstep(Math.max(0, Math.min(1, (q - 0.28) / 0.44)))
            for (let i = 0; i < L; i++) {
              if (lowFx && (i === 1 || i === 3)) continue
              const ri = Math.max(0, Math.min(1, (p - inDelay[i]) * inSpeed[i]))
              const si = smoothstep(ri)
              const oi = baseAlpha[i] * (0.14 * haze + 0.86 * si) * layerFade
              const split = (1 - si)
              const rx = (i - mid) * xSpread * split * 0.48
              const layerK = Math.abs(i - mid) / mid
              const y = -(1 - si) * (4.4 * rise[i] + 1.05 * layerK)
              layers[i].style.opacity = String(oi)
              layers[i].style.transform = `translate3d(${rx}px, ${(y - (0.28 * Math.abs(i - mid) * split))}px, 0)`
              const ghost = (1 - si) * (1 - clearK)
              const sc = scaleMax[i] * ghost * 0.55
              const bl = blurMax[i] * ghost * (lowFx ? 1.10 : 1.26)
              if (doFilter) setFxParams(i, 0.018 - 0.010 * si, sc, bl)
            }
          }

          if (t < 1) {
            requestAnimationFrame(draw)
            return
          }

          for (let i = 0; i < L; i++) setFxParams(i, 0.012, 0, 0)
          if (ashCanvas && ashCtx) {
            ashCanvas.style.opacity = '0'
            ashCtx.setTransform(1, 0, 0, 1, 0, 0)
            ashCtx.clearRect(0, 0, ashCanvas.width, ashCanvas.height)
          }
          for (let i = 0; i < L; i++) {
            try { if (fxTurbs[i]) fxTurbs[i].setAttribute('numOctaves', '2') } catch (_) {}
          }
          for (let i = 0; i < L; i++) {
            layers[i].style.opacity = '0'
            layers[i].textContent = ''
            layers[i].style.color = ''
            layers[i].style.display = ''
          }
          para.style.opacity = '1'
          try { if (dbg) console.log('[fx] end para->1') } catch (_) {}
          reader.style.overflow = prevOverflow || 'auto'
          fxRunning = false
          try { done && done() } catch (_) {}
        }
        requestAnimationFrame(draw)
      }

      let canvasFxOff = null
      let canvasFxOc = null
      const playTextCanvasFx = (oldText, newText, done) => {
        if (fxRunning) { try { done && done() } catch (_) {} ; return }
        if (!fxCanvas || typeof fxCanvas.getContext !== 'function') { playTextSvgFx(oldText, newText, done); return }
        fxRunning = true
        const prevOverflow = reader.style.overflow
        reader.style.overflow = 'hidden'
        para.style.opacity = '0'
        for (let i = 0; i < fxTexts.length; i++) {
          fxTexts[i].style.opacity = '0'
          fxTexts[i].style.display = 'none'
          fxTexts[i].textContent = ''
        }

        const host = para.parentElement
        const w = Math.max(1, Math.round((host ? host.clientWidth : reader.clientWidth) || 1))
        const h = Math.max(1, Math.round((host ? host.clientHeight : reader.clientHeight) || 1))
        const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1))
        fxCanvas.width = Math.round(w * dpr)
        fxCanvas.height = Math.round(h * dpr)
        fxCanvas.style.opacity = '1'
        const ctx = fxCanvas.getContext('2d')
        if (!ctx) {
          fxCanvas.style.opacity = '0'
          for (let i = 0; i < fxTexts.length; i++) fxTexts[i].style.display = ''
          para.style.opacity = '1'
          reader.style.overflow = prevOverflow || 'auto'
          fxRunning = false
          try { done && done() } catch (_) {}
          return
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        ctx.clearRect(0, 0, w, h)

        const sp = getComputedStyle(para)
        const fs = Math.max(10, parseFloat(sp.fontSize) || 15)
        const lh = (() => {
          const raw = sp.lineHeight
          const n = parseFloat(raw)
          if (raw && raw.endsWith('px') && Number.isFinite(n)) return n
          if (Number.isFinite(n) && n > 1 && n < 4) return n * fs
          return fs * 1.8
        })()
        const font = `${sp.fontWeight || '400'} ${Math.round(fs)}px ${sp.fontFamily || ''}`
        const color = sp.color || 'rgba(226,226,232,.84)'
        ctx.font = font
        ctx.textBaseline = 'alphabetic'
        ctx.fillStyle = color

        const wrapLines = (text, measureCtx, maxW) => {
          const paras = String(text || '').split('\n')
          const lines = []
          for (let pi = 0; pi < paras.length; pi++) {
            const seg = paras[pi]
            if (!seg) { lines.push(''); continue }
            let cur = ''
            for (let ci = 0; ci < seg.length; ci++) {
              const ch = seg[ci]
              const nx = cur + ch
              if (measureCtx.measureText(nx).width <= maxW) { cur = nx; continue }
              if (cur) lines.push(cur)
              cur = ch
            }
            if (cur) lines.push(cur)
          }
          return lines
        }
        const oldLines = wrapLines(oldText, ctx, w)
        const newLines = wrapLines(newText, ctx, w)
        const y0 = Math.max(1, Math.round(fs))
        const drawLines = (lines, dx, dy) => {
          let y = y0 + dy
          for (let i = 0; i < lines.length; i++) {
            if (y > h) break
            const line = lines[i]
            if (line) ctx.fillText(line, dx, y)
            y += lh
          }
        }

        const ash = []
        const initAsh = () => {
          const s = 0.42
          const ow = Math.max(1, Math.floor(w * s))
          const oh = Math.max(1, Math.floor(h * s))
          if (!canvasFxOff) canvasFxOff = document.createElement('canvas')
          canvasFxOff.width = ow
          canvasFxOff.height = oh
          if (!canvasFxOc) canvasFxOc = canvasFxOff.getContext('2d', { willReadFrequently: true })
          const oc = canvasFxOc
          if (!oc) return
          oc.setTransform(1, 0, 0, 1, 0, 0)
          oc.clearRect(0, 0, ow, oh)
          oc.font = `${sp.fontWeight || '400'} ${Math.round(fs * s)}px ${sp.fontFamily || ''}`
          oc.textBaseline = 'alphabetic'
          oc.fillStyle = '#fff'
          const lines = wrapLines(oldText, oc, ow)
          let y = Math.max(1, Math.round(fs * s))
          for (let i = 0; i < lines.length; i++) {
            if (y > oh) break
            const line = lines[i]
            if (line) oc.fillText(line, 0, y)
            y += lh * s
          }
          const img = oc.getImageData(0, 0, ow, oh).data
          const alphaAt = (x, y) => img[(y * ow + x) * 4 + 3]
          const isEdge = (x, y) => {
            if (x <= 0 || y <= 0 || x >= ow - 1 || y >= oh - 1) return false
            const a = alphaAt(x, y)
            if (a < 120) return false
            return alphaAt(x - 1, y) < 25 || alphaAt(x + 1, y) < 25 || alphaAt(x, y - 1) < 25 || alphaAt(x, y + 1) < 25
          }
          const maxAsh = Math.max(10, FX_PERF_LOW ? 14 : 18)
          let made = 0
          let tries = 0
          while (made < maxAsh && tries < 1500) {
            tries++
            const xx = 1 + ((Math.random() * (ow - 2)) | 0)
            const yy = 1 + ((Math.random() * (oh - 2)) | 0)
            if (!isEdge(xx, yy)) continue
            const life = rand(320, 520)
            ash.push({
              x: xx / s,
              y: yy / s,
              vx: rand(-3.4, 3.4),
              vy: -rand(22, 34),
              r: rand(0.7, 1.25),
              a: rand(0.10, 0.22),
              age: 0,
              life,
              start: rand(0, 120),
            })
            made++
          }
        }
        initAsh()

        const clipStripe = (kind) => {
          ctx.beginPath()
          if (kind === 0) {
            const step = 56
            const band = 30
            for (let x = 0; x < w; x += step) ctx.rect(x, 0, band, h)
            ctx.clip()
            return
          }
          if (kind === 1) {
            const step = 52
            const band = 28
            for (let y = 0; y < h; y += step) ctx.rect(0, y, w, band)
            ctx.clip()
            return
          }
          ctx.save()
          ctx.translate(w / 2, h / 2)
          ctx.rotate(0.52)
          ctx.translate(-w / 2, -h / 2)
          ctx.beginPath()
          const step = 60
          const band = 30
          for (let x = -h; x < w + h; x += step) ctx.rect(x, -h, band, h * 3)
          ctx.clip()
          ctx.restore()
        }

        const t0 = performance.now()
        const dur = Math.max(520, Number(new URLSearchParams(location.search).get('fxdur')) || 760)
        const smoothstep = (x) => x * x * (3 - 2 * x)
        let switched = false
        let lastNow = t0

        const drawAsh = (dt, t01) => {
          if (!ash.length) return
          const fade = 1 - smoothstep(Math.max(0, Math.min(1, (t01 - 0.06) / 0.60)))
          if (fade <= 0.001) return
          for (let i = 0; i < ash.length; i++) {
            const p = ash[i]
            p.start -= dt
            if (p.start > 0) continue
            p.age += dt
            if (p.age >= p.life) continue
            const u = smoothstep(Math.max(0, Math.min(1, p.age / p.life)))
            p.x += p.vx * (dt / 1000)
            p.y += p.vy * (dt / 1000)
            const a = p.a * (1 - u) * fade
            if (a <= 0.001) continue
            ctx.globalAlpha = a
            ctx.fillStyle = 'rgba(226,226,232,1)'
            ctx.beginPath()
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
            ctx.fill()
          }
          ctx.globalAlpha = 1
          ctx.fillStyle = color
        }

        const draw = (now) => {
          const dt = Math.max(0, Math.min(48, now - lastNow))
          lastNow = now
          const t = Math.max(0, Math.min(1, (now - t0) / dur))
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
          ctx.clearRect(0, 0, w, h)
          ctx.font = font
          ctx.textBaseline = 'alphabetic'
          ctx.fillStyle = color

          if (t < 0.56) {
            const p = smoothstep(t / 0.56)
            const layerAlpha = [0.52, 0.82, 1.0]
            const delay = [0.00, 0.03, 0.01]
            const speed = [1.10, 1.00, 1.08]
            for (let k = 0; k < 3; k++) {
              const rk = Math.max(0, Math.min(1, (p - delay[k]) * speed[k]))
              const a = (1 - rk) * layerAlpha[k]
              if (a <= 0.002) continue
              const rise = -12.5 * rk * (0.94 + 0.06 * k)
              const sx = (k - 1) * 2.0 * (1 - rk)
              ctx.save()
              ctx.globalAlpha = a
              ctx.translate(sx, rise)
              clipStripe(k)
              drawLines(oldLines, 0, 0)
              ctx.restore()
            }
            drawAsh(dt, t)
          } else {
            if (!switched) {
              switched = true
              para.textContent = String(newText || '')
            }
            const q = Math.max(0, Math.min(1, (t - 0.56) / 0.44))
            const p = smoothstep(q)
            const haze = smoothstep(Math.max(0, Math.min(1, q / 0.26)))
            const clearK = smoothstep(Math.max(0, Math.min(1, (q - 0.28) / 0.44)))

            const hazeA = 0.06 * haze * (1 - 0.7 * clearK)
            if (hazeA > 0.001) {
              ctx.globalAlpha = hazeA
              ctx.fillStyle = 'rgba(226,226,232,1)'
              drawLines(newLines, 0, -1)
              drawLines(newLines, 0, 1)
              drawLines(newLines, -1, 0)
              drawLines(newLines, 1, 0)
              ctx.globalAlpha = 1
              ctx.fillStyle = color
            }

            const layerAlpha = [0.58, 0.86, 1.0]
            const delay = [0.00, 0.05, 0.00]
            const speed = [1.25, 1.05, 1.15]
            for (let k = 0; k < 3; k++) {
              const rk = Math.max(0, Math.min(1, (p - delay[k]) * speed[k]))
              const a = (0.14 * haze + 0.86 * rk) * layerAlpha[k]
              if (a <= 0.002) continue
              const off = (1 - rk) * (4.4 + 0.7 * k) * (1 - clearK)
              const rise = -off
              const sx = (k - 1) * 1.8 * (1 - rk) * (1 - clearK)
              ctx.save()
              ctx.globalAlpha = a
              ctx.translate(sx, rise)
              clipStripe(k)
              drawLines(newLines, 0, 0)
              ctx.restore()
            }

            ctx.save()
            ctx.globalAlpha = p
            drawLines(newLines, 0, 0)
            ctx.restore()
          }

          if (t < 1) {
            requestAnimationFrame(draw)
            return
          }

          fxCanvas.style.opacity = '0'
          for (let i = 0; i < fxTexts.length; i++) fxTexts[i].style.display = ''
          para.style.opacity = '1'
          reader.style.overflow = prevOverflow || 'auto'
          fxRunning = false
          try { done && done() } catch (_) {}
        }
        requestAnimationFrame(draw)
      }

      const playTextElegantFx = (oldText, newText, done) => {
        if (fxRunning) { try { done && done() } catch (_) {} ; return }
        const oldLayer = fxTexts[1] || fxTexts[0]
        const newLayer = fxTexts[2] || fxTexts[3] || fxTexts[4] || fxTexts[0]
        if (!oldLayer || !newLayer) { playTextSvgFx(oldText, newText, done); return }

        fxRunning = true
        const prevOverflow = reader.style.overflow
        reader.style.overflow = 'hidden'
        para.style.opacity = '0'

        const sp = getComputedStyle(para)
        const col = sp.color || 'rgba(226,226,232,.84)'
        for (let i = 0; i < fxTexts.length; i++) {
          fxTexts[i].style.opacity = '0'
          fxTexts[i].style.display = (fxTexts[i] === oldLayer || fxTexts[i] === newLayer) ? '' : 'none'
          fxTexts[i].style.filter = 'none'
          fxTexts[i].style.webkitMaskImage = 'none'
          fxTexts[i].style.maskImage = 'none'
          fxTexts[i].style.textShadow = 'none'
          fxTexts[i].style.transform = 'translate3d(0px,0px,0)'
          fxTexts[i].style.color = ''
        }

        oldLayer.style.color = col
        newLayer.style.color = col
        oldLayer.textContent = String(oldText || '')
        newLayer.textContent = String(newText || '')
        oldLayer.style.opacity = '1'
        newLayer.style.opacity = '0'
        newLayer.style.transform = 'translate3d(0px,8px,0)'
        newLayer.style.filter = 'blur(1.1px)'
        newLayer.style.textShadow = '0 0 14px rgba(226,226,232,0.10)'

        const smoothstep = (x) => x * x * (3 - 2 * x)
        const t0 = performance.now()
        const dur = Math.max(360, Number(new URLSearchParams(location.search).get('fxdur')) || 480)

        const draw = (now) => {
          const t = Math.max(0, Math.min(1, (now - t0) / dur))
          const p = smoothstep(t)

          const op = 1 - p
          const np = p

          const oldY = -6 * p
          const newY = 8 * (1 - p)

          const oldBlur = 0.9 * p
          const newBlur = 1.1 * (1 - p)

          oldLayer.style.opacity = String(0.96 * op)
          oldLayer.style.transform = `translate3d(0px,${oldY.toFixed(3)}px,0)`
          oldLayer.style.filter = oldBlur > 0.001 ? `blur(${oldBlur.toFixed(3)}px)` : 'none'
          oldLayer.style.textShadow = oldBlur > 0.001 ? `0 0 ${(10 * p).toFixed(2)}px rgba(226,226,232,0.08)` : 'none'

          newLayer.style.opacity = String(0.98 * np)
          newLayer.style.transform = `translate3d(0px,${newY.toFixed(3)}px,0)`
          newLayer.style.filter = newBlur > 0.001 ? `blur(${newBlur.toFixed(3)}px)` : 'none'
          newLayer.style.textShadow = newBlur > 0.001 ? `0 0 ${(14 * (1 - p)).toFixed(2)}px rgba(226,226,232,0.10)` : 'none'

          if (t < 1) {
            requestAnimationFrame(draw)
            return
          }

          oldLayer.style.opacity = '0'
          newLayer.style.opacity = '0'
          oldLayer.style.transform = 'translate3d(0px,0px,0)'
          newLayer.style.transform = 'translate3d(0px,0px,0)'
          oldLayer.style.filter = 'none'
          newLayer.style.filter = 'none'
          oldLayer.style.textShadow = 'none'
          newLayer.style.textShadow = 'none'
          oldLayer.textContent = ''
          newLayer.textContent = ''
          for (let i = 0; i < fxTexts.length; i++) fxTexts[i].style.display = ''
          para.style.opacity = '1'
          reader.style.overflow = prevOverflow || 'auto'
          fxRunning = false
          try { done && done() } catch (_) {}
        }
        requestAnimationFrame(draw)
      }

      const playTextBreathFx = (oldText, newText, done) => {
        if (fxRunning) { try { done && done() } catch (_) {} ; return }
        const layer = fxTexts[2] || fxTexts[0]
        if (!layer) { try { done && done() } catch (_) {} ; return }
        fxRunning = true
        const prevOverflow = reader.style.overflow
        reader.style.overflow = 'hidden'
        para.style.opacity = '0'

        const sp = getComputedStyle(para)
        const col = sp.color || 'rgba(226,226,232,.84)'
        for (let i = 0; i < fxTexts.length; i++) {
          fxTexts[i].style.opacity = '0'
          fxTexts[i].style.display = (fxTexts[i] === layer) ? '' : 'none'
          fxTexts[i].style.filter = 'none'
          fxTexts[i].style.webkitMaskImage = 'none'
          fxTexts[i].style.maskImage = 'none'
          fxTexts[i].style.textShadow = 'none'
          fxTexts[i].style.transform = 'translate3d(0px,0px,0)'
          fxTexts[i].style.color = ''
        }

        layer.style.color = col
        layer.textContent = String(oldText || '')
        layer.style.opacity = '1'

        const smoothstep = (x) => x * x * (3 - 2 * x)
        const t0 = performance.now()
        const dur = Math.max(520, Number(new URLSearchParams(location.search).get('fxdur')) || 720)
        const split = 0.50
        let switched = false

        const draw = (now) => {
          const t = Math.max(0, Math.min(1, (now - t0) / dur))
          if (t < split) {
            const p = smoothstep(t / split)
            const y = -10 * p
            layer.style.opacity = String(0.92 * (1 - p))
            layer.style.transform = `translate3d(0px,${y.toFixed(3)}px,0)`
            const haze = p
            layer.style.filter = haze > 0.001 ? `blur(${(0.8 * haze).toFixed(3)}px)` : 'none'
            layer.style.textShadow = haze > 0.001 ? `0 0 ${(10 * haze).toFixed(2)}px rgba(226,226,232,0.10)` : 'none'
          } else {
            const q = Math.max(0, Math.min(1, (t - split) / (1 - split)))
            const p = smoothstep(q)
            if (!switched) {
              switched = true
              const nt = String(newText || '')
              layer.textContent = nt
            }
            const haze = 1 - p
            const y = 8 * (1 - p)
            const a = Math.min(1, 0.08 * haze + 0.92 * p)
            layer.style.opacity = String(a)
            layer.style.transform = `translate3d(0px,${y.toFixed(3)}px,0)`
            layer.style.filter = haze > 0.001 ? `blur(${(0.45 * haze).toFixed(3)}px)` : 'none'
            layer.style.textShadow = haze > 0.001 ? `0 0 ${(14 * haze).toFixed(2)}px rgba(226,226,232,0.12)` : 'none'
          }

          if (t < 1) {
            requestAnimationFrame(draw)
            return
          }

          layer.style.opacity = '0'
          layer.style.transform = 'translate3d(0px,0px,0)'
          layer.style.filter = 'none'
          layer.style.textShadow = 'none'
          layer.textContent = ''
          for (let i = 0; i < fxTexts.length; i++) fxTexts[i].style.display = ''
          para.style.opacity = '1'
          reader.style.overflow = prevOverflow || 'auto'
          fxRunning = false
          try { done && done() } catch (_) {}
        }
        requestAnimationFrame(draw)
      }

      const playTextSmokeFx = (oldText, newText, done) => {
        const fx = new URLSearchParams(location.search).get('fx') || ''
        if (fx === 'svg' || fx === 'smoke') { playTextSvgFx(oldText, newText, done); return }
        if (fx === 'canvas') { playTextCanvasFx(oldText, newText, done); return }
        if (fx === 'breath') { playTextBreathFx(oldText, newText, done); return }
        if (fx === 'elegant') { playTextElegantFx(oldText, newText, done); return }
        playTextElegantFx(oldText, newText, done)
      }
