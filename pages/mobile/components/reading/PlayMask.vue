<template>
  <view v-if="open" class="playmask">
    <button class="playbtn" @click="$emit('play')">Play</button>
  </view>
</template>

<script setup>
defineProps({
  open: { type: Boolean, default: false }
})

defineEmits(['play'])
</script>

<style scoped>
.playmask{
  position:fixed;
  inset:0;
  z-index:9;
  display:flex;
  align-items:center;
  justify-content:center;
  background:rgba(17,19,24,.35);
  -webkit-backdrop-filter: blur(16px);
  backdrop-filter: blur(16px);
}
.playbtn{
  padding:12px 18px;
  border-radius:9999px;
  border:1px solid rgba(255,255,255,.10);
  background:rgba(255,255,255,.06);
  color:rgba(226,226,232,.92);
  letter-spacing:.16em;
  font-size:12px;
}
.playbtn::after{display:none}
.playbtn:active{transform:scale(.98)}
</style>
