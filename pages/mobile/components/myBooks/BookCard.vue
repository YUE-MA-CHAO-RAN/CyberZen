<template>
  <view class="card" @click="onOpen" @longpress="onDelete">
    <view class="cover mz-glass" :style="coverStyle">
      <FlowIcon name="menu_book" :size="28" color="rgba(226,226,232,.78)" class="cover-ic" />
    </view>
    <view class="meta">
      <text class="title">{{ title }}</text>
      <text class="sub">{{ sub }}</text>
    </view>
  </view>
</template>

<script setup>
import { computed, ref } from 'vue'
import FlowIcon from '../../../index/components/FlowIcon.vue'

const props = defineProps({
  seed: { type: String, default: '' },
  title: { type: String, default: '' },
  chapterCount: { type: Number, default: 0 },
  subtitle: { type: String, default: '' }
})

const sub = computed(() => props.subtitle || `${Math.max(0, Number(props.chapterCount) || 0)} 章`)

const hash32 = (s) => {
  let h = 2166136261
  const str = String(s || '')
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

const coverStyle = computed(() => {
  const h = hash32(props.seed || props.title)
  const hue = h % 360
  const hue2 = (hue + 24 + ((h >> 8) % 18)) % 360
  const a1 = 0.18
  const a2 = 0.10
  return {
    backgroundImage: `linear-gradient(145deg, hsla(${hue}, 92%, 62%, ${a1}), hsla(${hue2}, 92%, 52%, ${a2}))`,
  }
})

const suppressOpen = ref(false)

const onOpen = () => {
  if (suppressOpen.value) return
  suppressOpen.value = true
  setTimeout(() => { suppressOpen.value = false }, 650)
  emit('open')
}

const emit = defineEmits(['open', 'delete'])

const onDelete = () => {
  suppressOpen.value = true
  setTimeout(() => { suppressOpen.value = false }, 420)
  emit('delete')
}
</script>

<style scoped>
.mz-glass{
  background:rgba(226,226,232,.06);
  border:1px solid rgba(219,252,255,.10);
  backdrop-filter: blur(16px);
}
.card{
  width:100%;
  text-align:left;
  display:flex;
  flex-direction:column;
  gap:6px;
}
.card:active{transform:scale(.996);opacity:.96;}
.cover{
  width:100%;
  aspect-ratio: 5 / 6;
  border-radius:14px;
  overflow:hidden;
  display:flex;
  align-items:center;
  justify-content:center;
  position:relative;
}
.cover-ic{
  opacity:.62;
  transform:translateY(-1px);
}
.meta{
  min-width:0;
  display:flex;
  flex-direction:column;
  gap:4px;
  padding:0 1px;
}
.title{
  color:#e2e2e8;
  font-size:12px;
  line-height:1.3;
  display:-webkit-box;
  -webkit-box-orient:vertical;
  -webkit-line-clamp:2;
  overflow:hidden;
}
.sub{
  color:rgba(226,226,232,.55);
  font-size:10px;
  letter-spacing:.06em;
}
</style>
