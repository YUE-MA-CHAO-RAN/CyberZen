<template>
  <view class="panel panel-list">
    <view class="panel-inner">
      <view class="list-head">
        <text class="list-title">目录</text>
        <text class="list-sub">选择一章开始夜读</text>
      </view>
      <view class="list">
        <button
          v-for="(c, idx) in chapters"
          :key="idx"
          class="item"
          :class="idx === safeIndex ? 'on' : ''"
          @click="$emit('setChapter', idx)"
        >
          <text class="n">CH {{ idx + 1 }}</text>
          <text class="t">{{ c }}</text>
        </button>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  open: { type: Boolean, default: false },
  chapterIndex: { type: Number, default: 0 }
})

defineEmits(['setChapter'])

const chapters = [
  '雨声是时间的纹理',
  '雪的白，替你整理思绪',
  '你与世界之间的微光'
]

const safeIndex = computed(() => Math.max(0, Number(props.chapterIndex) || 0) % chapters.length)
</script>

<style scoped>
.list-head{
  display:flex;
  align-items:baseline;
  justify-content:space-between;
  gap:10px;
  padding:4px 2px 10px;
}
.list-title{
  font-size:12px;
  letter-spacing:.16em;
  color:rgba(226,226,232,.72);
}
.list-sub{
  font-size:11px;
  color:rgba(226,226,232,.45);
}
.list{
  display:flex;
  flex-direction:column;
  gap:8px;
}
.item{
  display:flex;
  align-items:baseline;
  gap:10px;
  padding:10px 12px;
  border-radius:14px;
  border:1px solid rgba(255,255,255,.08);
  background:rgba(255,255,255,.03);
  text-align:left;
}
.item::after{display:none}
.item:active{transform:scale(.995);background:rgba(255,255,255,.05)}
.item.on{
  border-color: rgba(0,219,233,.22);
  background:rgba(0,219,233,.10);
}
.n{
  font-size:10px;
  letter-spacing:.16em;
  color:rgba(226,226,232,.55);
  min-width:56px;
}
.t{
  font-size:13px;
  color:rgba(226,226,232,.85);
}
</style>
