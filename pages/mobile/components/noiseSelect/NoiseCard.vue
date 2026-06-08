<template>
  <button :class="['card', selected ? 'sel' : '', full ? 'full' : '']" @click="$emit('click')">
    <view class="top">
      <view class="dot" :style="{ background: dot }"></view>
      <view style="flex:1"></view>
      <view class="kebab">⋮</view>
    </view>
    <view class="bottom">
      <text class="name">{{ title }}</text>
      <text class="sub">{{ subtitle }}</text>
    </view>
    <view v-if="selected" class="check">✓</view>
  </button>
</template>

<script setup>
defineProps({
  title: { type: String, default: '' },
  subtitle: { type: String, default: '' },
  dot: { type: String, default: '#00dbe9' },
  selected: { type: Boolean, default: false },
  full: { type: Boolean, default: false }
})
defineEmits(['click'])
</script>

<style scoped>
.card{border:1px solid rgba(255,255,255,.10);border-radius:20px;background:rgba(255,255,255,.03);padding:16px 16px 18px;min-height:186px;display:flex;flex-direction:column;justify-content:space-between;position:relative;text-align:left;overflow:hidden;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);}
.card::after{display:none}
.card::before{
  content:'';
  position:absolute;
  right:-70px;
  bottom:-90px;
  width:220px;
  height:220px;
  border-radius:9999px;
  background:
    radial-gradient(circle at 30% 30%, rgba(226,226,232,.22), rgba(226,226,232,0) 60%),
    radial-gradient(circle at 60% 70%, rgba(0,219,233,.14), rgba(0,219,233,0) 62%);
  opacity:.45;
  pointer-events:none;
}
.card::marker{display:none}
.card.full{grid-column:1 / -1;}
.card.sel{border-color:rgba(0,219,233,.28);background:rgba(0,219,233,.06);}
.top{display:flex;align-items:center;gap:10px;}
.dot{width:22px;height:22px;border-radius:9999px;}
.kebab{width:28px;height:28px;display:flex;align-items:center;justify-content:center;font-size:18px;color:rgba(226,226,232,.38);}
.bottom{display:flex;flex-direction:column;gap:6px;padding:18px 0 6px;align-items:center;justify-content:flex-end;text-align:center;}
.name{font-size:15px;letter-spacing:.12em;color:rgba(226,226,232,.92);font-weight:600;}
.sub{font-size:11px;letter-spacing:.14em;color:rgba(226,226,232,.45);}
.check{position:absolute;top:14px;left:14px;width:30px;height:30px;border-radius:9999px;background:rgba(0,219,233,.22);border:1px solid rgba(0,219,233,.28);display:flex;align-items:center;justify-content:center;color:rgba(226,226,232,.92);font-size:14px;}
</style>
