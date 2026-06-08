<template>
  <view class="center">
    <view class="card zen">
      <view class="card-inner">
        <textarea
          class="deck"
          :class="fontClass"
          :value="modelValue"
          placeholder="building things is a metaphor of real life, in many ways, dreams, goals, challenges."
          @input="$emit('update:modelValue', $event.detail.value)"
        />
        <view class="deck-footer">
          <view class="hint">FlowSpace</view>
          <view class="hint">{{ modeText }}</view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  modelValue: { type: String, default: '' },
  font: { type: String, default: 'sans' },
  mode: { type: String, default: 'rain' }
})

defineEmits(['update:modelValue'])

const fontClass = computed(() => (props.font === 'hand' ? 'font-hand' : props.font === 'serif' ? 'font-serif' : 'font-sans'))
const modeText = computed(() => (props.mode === 'rain' ? 'RAIN' : 'STAR'))
</script>

