<template>
  <!-- #ifdef H5 -->
  <template v-if="mobile">
    <video
      :key="videoKey"
      id="fs-bg-video"
      class="fs-bg-media"
      :src="videoSrc"
      :style="{ filter: videoFilter }"
      :muted="true"
      :autoplay="true"
      :loop="true"
      :controls="false"
      :show-center-play-btn="false"
      :show-fullscreen-btn="false"
      :show-mute-btn="false"
      :show-play-btn="false"
      :object-fit="'cover'"
      playsinline
      webkit-playsinline
    ></video>
  </template>
  <template v-else>
    <canvas
      id="rain-canvas"
      class="shader-canvas"
      :style="{ display: mode === 'rain' ? 'block' : 'none' }"
    ></canvas>
    <canvas
      id="snow-canvas"
      class="shader-canvas"
      :style="{ display: mode === 'star' ? 'block' : 'none', filter: mode === 'star' ? snowFilter : 'none' }"
    ></canvas>
  </template>
  <!-- #endif -->

  <!-- #ifndef H5 -->
  <template v-if="mobile">
    <video
      :key="videoKey"
      id="fs-bg-video"
      class="fs-bg-media"
      :src="videoSrc"
      :style="{ filter: videoFilter }"
      :muted="true"
      :autoplay="true"
      :loop="true"
      :controls="false"
      :show-center-play-btn="false"
      :show-fullscreen-btn="false"
      :show-mute-btn="false"
      :show-play-btn="false"
      :object-fit="'cover'"
    ></video>
  </template>
  <image
    v-else
    class="fs-bg-image"
    :src="bgSrc"
    mode="aspectFill"
    :style="{ filter: videoFilter }"
  ></image>
  <!-- #endif -->

  <view
    class="shader-overlay"
    :style="{ backdropFilter: mode === 'star' ? overlayBlur : 'none' }"
  ></view>
</template>

<script setup>
import { onMounted, ref, watch, computed } from 'vue'
import { RAIN_SHADER_SOURCE, SNOW_SHADER_SOURCE, ensureShaderScript } from '@/flowspace/shaders'

const props = defineProps({
  mode: { type: String, required: true },
  rain: { type: Number, required: true },
  blur: { type: Number, required: true },
  channel0: { type: Number, required: true },
  mobile: { type: Boolean, default: false }
})

const clamp01 = (v) => Math.min(1, Math.max(0, v))

const rainCanvas = ref(null)
const snowCanvas = ref(null)

const snowFilter = computed(() => `blur(${Math.round(props.blur)}px) saturate(1.05)`)
const overlayBlur = computed(() => `blur(${Math.max(0, Math.round(props.blur) - 2)}px)`)
const videoFilter = computed(() => `blur(${Math.round(props.blur)}px) saturate(1.05)`)

const videoSrc = computed(() => {
  const file = props.mode === 'rain' ? '窗外新雨.mp4' : '新雪.mp4'
  const rel = `static/video/${file}`
  try {
    if (typeof plus !== 'undefined' && plus.io && plus.io.convertLocalFileSystemURL) {
      return plus.io.convertLocalFileSystemURL(`_www/${rel}`)
    }
  } catch (_) {}
  return encodeURI(`/${rel}`)
})

const videoKey = computed(() => `${props.mode}:${videoSrc.value}`)

const bgSrc = computed(() => {
  const i = Number(props.channel0) || 0
  if (props.mode === 'rain') return `/static/image/${i}.png`
  return '/static/image/1.png'
})

let rainGl = null
let rainTex = null
let lastChannel0 = null

const loadImage = (src) => new Promise((resolve, reject) => {
  const img = new Image()
  img.decoding = 'async'
  img.onload = () => resolve(img)
  img.onerror = reject
  img.src = src
})

const updateChannel0 = async (index) => {
  const i = Number(index) || 0
  lastChannel0 = i
  if (!rainGl || !rainTex) return
  const img = await loadImage(`/static/image/${i}.png`).catch(() => null)
  if (!img) return
  if (lastChannel0 !== i) return
  rainGl.bindTexture(rainGl.TEXTURE_2D, rainTex)
  rainGl.pixelStorei(rainGl.UNPACK_FLIP_Y_WEBGL, 1)
  rainGl.texImage2D(rainGl.TEXTURE_2D, 0, rainGl.RGBA, rainGl.RGBA, rainGl.UNSIGNED_BYTE, img)
  rainGl.pixelStorei(rainGl.UNPACK_FLIP_Y_WEBGL, 0)
  rainGl.bindTexture(rainGl.TEXTURE_2D, null)
}

const loadScriptOnce = (src) => new Promise((resolve, reject) => {
  if (typeof document === 'undefined') return resolve(false)
  const existing = Array.from(document.getElementsByTagName('script')).find((s) => s.src === src)
  if (existing) return resolve(true)
  const el = document.createElement('script')
  el.src = src
  el.onload = () => resolve(true)
  el.onerror = reject
  document.head.appendChild(el)
})

onMounted(async () => {
  // #ifdef H5
  if (props.mobile) return
  rainCanvas.value = document.getElementById('rain-canvas')
  snowCanvas.value = document.getElementById('snow-canvas')
  ensureShaderScript('RainShader', RAIN_SHADER_SOURCE)
  ensureShaderScript('SnowShader', SNOW_SHADER_SOURCE)
  await loadScriptOnce('https://xemantic.github.io/shader-web-background/dist/shader-web-background.min.js').catch(() => false)
  const swb = window.shaderWebBackground
  if (!swb || !rainCanvas.value || !snowCanvas.value) return

  swb.shade({
    canvas: rainCanvas.value,
    onInit: (ctx) => {
      const gl = ctx.gl
      const tex = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, tex)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([16, 20, 28, 255]))
      gl.bindTexture(gl.TEXTURE_2D, null)
      ctx.iChannel0 = tex
      rainGl = gl
      rainTex = tex
      updateChannel0(props.channel0)
    },
    shaders: {
      RainShader: {
        uniforms: {
          iResolution: (gl, loc, ctx) => gl.uniform3f(loc, ctx.width, ctx.height, 1.0),
          iTime: (gl, loc) => gl.uniform1f(loc, performance.now() / 1000),
          iMouse: (gl, loc, ctx) => {
            const t = (performance.now() / 1000) % 102
            const mx = (t / 102) * ctx.width
            const my = clamp01(props.rain) * ctx.height
            gl.uniform4f(loc, mx, my, 1.0, 0.0)
          },
          iChannel0: (gl, loc, ctx) => ctx.texture(loc, ctx.iChannel0),
          uBlur: (gl, loc) => gl.uniform1f(loc, clamp01(props.blur / 20))
        }
      }
    }
  })

  swb.shade({
    canvas: snowCanvas.value,
    shaders: {
      SnowShader: {
        uniforms: {
          iResolution: (gl, loc, ctx) => gl.uniform2f(loc, ctx.width, ctx.height),
          iTime: (gl, loc) => gl.uniform1f(loc, performance.now() / 1000),
          uAmount: (gl, loc) => gl.uniform1f(loc, clamp01(props.rain))
        }
      }
    }
  })
  // #endif
})

watch(() => props.channel0, (v) => {
  // #ifdef H5
  if (props.mobile) return
  updateChannel0(v)
  // #endif
})

watch(() => props.mode, () => {
  const restart = () => {
    const ctx = uni.createVideoContext('fs-bg-video')
    ctx.stop()
    setTimeout(() => {
      try { ctx.seek(0) } catch (_) {}
      ctx.play()
    }, 80)
  }

  // #ifdef H5
  if (props.mobile) restart()
  // #endif
  // #ifndef H5
  if (props.mobile) restart()
  // #endif
})
</script>
