<template>
  <view v-if="open" class="fs-mixer glass-surface">
    <view class="fs-mixer-header">
      <view class="font-label-sm text-label-sm text-on-surface-variant">Vibe</view>
      <button class="fs-icon-btn text-on-surface-variant" @click="$emit('close')">
        <FlowIcon name="close" :size="18" />
      </button>
    </view>

    <view>
      <view class="fs-mixer-row">
        <view class="fs-mixer-rowhead">
          <text class="font-label-sm text-label-sm text-on-surface-variant">Rain</text>
          <text class="font-label-sm text-label-sm text-on-surface-variant">{{ Math.round(rain * 100) }}</text>
        </view>
        <slider :min="0" :max="100" :value="Math.round(rain * 100)" @changing="onSlider('rain', $event)" @change="onSlider('rain', $event)" />
      </view>

      <view class="fs-mixer-row">
        <view class="fs-mixer-rowhead">
          <text class="font-label-sm text-label-sm text-on-surface-variant">Blur</text>
          <text class="font-label-sm text-label-sm text-on-surface-variant">{{ Math.round(blur) }}</text>
        </view>
        <slider :min="0" :max="20" :value="Math.round(blur)" @changing="onSlider('blur', $event)" @change="onSlider('blur', $event)" />
      </view>

      <view class="fs-mixer-row">
        <view class="fs-mixer-rowhead">
          <text class="font-label-sm text-label-sm text-on-surface-variant">Noise</text>
          <text class="font-label-sm text-label-sm text-on-surface-variant">{{ Math.round(noise * 100) }}</text>
        </view>
        <slider :min="0" :max="100" :value="Math.round(noise * 100)" @changing="onSlider('noise', $event)" @change="onSlider('noise', $event)" />
      </view>

      <view class="fs-mixer-row">
        <view class="fs-mixer-rowhead">
          <text class="font-label-sm text-label-sm text-on-surface-variant">Blend</text>
          <text class="font-label-sm text-label-sm text-on-surface-variant">{{ Math.round(blend * 100) }}</text>
        </view>
        <slider :min="0" :max="100" :value="Math.round(blend * 100)" @changing="onSlider('blend', $event)" @change="onSlider('blend', $event)" />
      </view>

      <view class="fs-mixer-sep">
        <view class="fs-mixer-rowhead">
          <text class="font-label-sm text-label-sm text-on-surface-variant">iChannel0</text>
          <view class="fs-mixer-choices">
            <button
              v-for="n in [0,1]"
              :key="n"
              class="font-label-sm text-label-sm fs-action-btn"
              :class="n === channel0 ? 'text-primary' : 'text-on-surface-variant'"
              @click="$emit('update:channel0', n)"
            >{{ n }}</button>
          </view>
        </view>
      </view>

      <view class="fs-mixer-sep">
        <view class="fs-mixer-rowhead">
          <text class="font-label-sm text-label-sm text-on-surface-variant">Font</text>
          <view class="fs-mixer-choices">
            <button
              v-for="f in fonts"
              :key="f"
              class="font-label-sm text-label-sm fs-action-btn"
              :class="f === font ? 'text-primary' : 'text-on-surface-variant'"
              @click="$emit('update:font', f)"
            >{{ fLabel(f) }}</button>
          </view>
        </view>
      </view>

      <view class="fs-mixer-sep">
        <view class="fs-mixer-rowhead">
          <text class="font-label-sm text-label-sm text-on-surface-variant">Timer</text>
          <view class="fs-mixer-choices">
            <input
              class="text-on-surface-variant"
              type="number"
              min="1"
              max="180"
              :value="minutes"
              @input="$emit('update:minutes', toNum($event))"
            />
            <button class="font-label-sm text-label-sm fs-action-btn text-on-surface-variant" @click="$emit('start')">Start</button>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import FlowIcon from './FlowIcon.vue'

defineProps({
  open: { type: Boolean, required: true },
  rain: { type: Number, required: true },
  blur: { type: Number, required: true },
  noise: { type: Number, required: true },
  blend: { type: Number, required: true },
  channel0: { type: Number, required: true },
  font: { type: String, required: true },
  minutes: { type: Number, required: true }
})

const emit = defineEmits([
  'close',
  'start',
  'update:rain',
  'update:blur',
  'update:noise',
  'update:blend',
  'update:channel0',
  'update:font',
  'update:minutes'
])

const fonts = ['hand', 'serif', 'sans']

const toNum = (e) => {
  const v = e?.detail?.value ?? e?.target?.value
  return Number(v) || 0
}

const onSlider = (key, e) => {
  const v = toNum(e)
  if (key === 'blur') return emit(`update:${key}`, v)
  emit(`update:${key}`, Math.min(1, Math.max(0, v / 100)))
}

const fLabel = (f) => (f === 'hand' ? 'Hand' : f === 'serif' ? 'Serif' : 'Sans')
</script>

