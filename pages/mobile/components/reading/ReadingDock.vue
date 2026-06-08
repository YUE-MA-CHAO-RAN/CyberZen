<template>
  <view class="dock">
    <button class="dock-btn" :class="activePanel === 'list' ? 'active' : ''" @click="$emit('toggle', 'list')" aria-label="目录">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 6h16" />
        <path d="M4 12h10" />
        <path d="M4 18h16" />
      </svg>
    </button>
    <button class="dock-btn" :class="activePanel === 'font' ? 'active' : ''" @click="$emit('toggle', 'font')" aria-label="字体">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 19h16" />
        <path d="M7 19l5-14 5 14" />
        <path d="M9.5 13h5" />
      </svg>
    </button>
    <button class="dock-btn dock-center active" @click="$emit('toggle', 'tune')" aria-label="调节">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 2l1.3 4.6L18 8l-4.7 1.4L12 14l-1.3-4.6L6 8l4.7-1.4L12 2z" />
        <path d="M19 13l.8 2.8L22 16.6l-2.2.7L19 20l-.8-2.7L16 16.6l2.2-.8L19 13z" />
      </svg>
    </button>
    <button class="dock-btn" :class="activePanel === 'tune' ? 'active' : ''" @click="$emit('toggle', 'tune')" aria-label="模糊与噪音">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 6h6" />
        <path d="M14 6h6" />
        <path d="M4 12h10" />
        <path d="M18 12h2" />
        <path d="M4 18h4" />
        <path d="M12 18h8" />
      </svg>
    </button>
    <button class="dock-btn" @click="$emit('toggle', '')" aria-label="收起">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6 12h12" />
        <path d="M12 6v12" />
      </svg>
    </button>
  </view>
</template>

<script setup>
defineProps({
  activePanel: { type: String, default: '' }
})

defineEmits(['toggle'])
</script>
