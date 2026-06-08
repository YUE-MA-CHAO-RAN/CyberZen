<template>
  <view class="dock">
    <button class="dock-btn" :class="activePanel === 'font' ? 'active' : ''" @click="$emit('toggle', 'font')">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 19h16" />
        <path d="M7 19l5-14 5 14" />
        <path d="M9.5 13h5" />
      </svg>
    </button>
    <button class="dock-btn" @click="$emit('aux', 'shot')">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6 8h12" />
        <path d="M8 6h8" />
        <path d="M7 8l-1 12h14l-1-12" />
      </svg>
    </button>
    <button class="dock-btn" @click="$emit('aux', 'clip')">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M8 7h8" />
        <path d="M7 9h10v10H7z" />
        <path d="M10 12l5 3-5 3z" />
      </svg>
    </button>
    <button class="dock-btn dock-center active" @click="$emit('toggle', 'tune')">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 2l1.3 4.6L18 8l-4.7 1.4L12 14l-1.3-4.6L6 8l4.7-1.4L12 2z" />
        <path d="M19 13l.8 2.8L22 16.6l-2.2.7L19 20l-.8-2.7L16 16.6l2.2-.8L19 13z" />
      </svg>
    </button>
    <button class="dock-btn" :class="activePanel === 'tune' ? 'active' : ''" @click="$emit('toggle', 'tune')">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 6h6" />
        <path d="M14 6h6" />
        <path d="M10 6v0" />
        <path d="M4 12h10" />
        <path d="M18 12h2" />
        <path d="M14 12v0" />
        <path d="M4 18h4" />
        <path d="M12 18h8" />
        <path d="M8 18v0" />
      </svg>
    </button>
  </view>
</template>

<script setup>
defineProps({
  activePanel: { type: String, default: '' }
})

defineEmits(['toggle', 'aux'])
</script>

