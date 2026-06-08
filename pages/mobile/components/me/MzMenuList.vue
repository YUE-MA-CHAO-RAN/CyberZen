<template>
  <view class="mz-menu">
    <view class="mz-menu-primary">
      <button class="mz-item" @click="goJournal">
        <view class="mz-ic">
          <FlowIcon name="edit_note" :size="24" color="#00dbe9" />
        </view>
        <text class="mz-txt-lg">我的日记</text>
      </button>
      <button class="mz-item" @click="goReading">
        <view class="mz-ic">
          <FlowIcon name="menu_book" :size="24" color="#00dbe9" />
        </view>
        <text class="mz-txt-lg">我的阅读</text>
      </button>
    </view>

    <view class="mz-menu-secondary">
      <button class="mz-item" @click="noop">
        <view class="mz-ic mz-ic-dim">
          <FlowIcon name="tune" :size="22" color="#b9cacb" />
        </view>
        <text class="mz-txt-sm">心境统计</text>
      </button>
      <button class="mz-item" @click="noop">
        <view class="mz-ic mz-ic-dim">
          <FlowIcon name="spark" :size="22" color="#b9cacb" />
        </view>
        <text class="mz-txt-sm">禅意收藏</text>
      </button>
      <button class="mz-item" @click="noop">
        <view class="mz-ic mz-ic-dim">
          <FlowIcon name="auto_awesome" :size="22" color="#b9cacb" />
        </view>
        <text class="mz-txt-sm">账户设置</text>
      </button>
    </view>
  </view>
</template>

<script setup>
import FlowIcon from '../../../index/components/FlowIcon.vue'

const noop = () => {}

const goJournal = () => {
  uni.navigateTo({ url: '/pages/mobile/journal' })
}

const goReading = () => {
  uni.navigateTo({ url: '/pages/mobile/reading' })
}
</script>

<style scoped>
.mz-menu{
  display:flex;
  flex-direction:column;
  gap:34px;
  align-items:flex-start;
}
.mz-menu-primary{
  display:flex;
  flex-direction:column;
  gap:24px;
  padding-bottom:32px;
  width:100%;
  align-items:flex-start;
}
.mz-menu-secondary{
  display:flex;
  flex-direction:column;
  gap:22px;
  opacity:.60;
  width:100%;
  align-items:flex-start;
}
.mz-item{
  display:flex;
  align-items:center;
  gap:16px;
  padding:0;
  border:0;
  background:transparent;
  text-align:left;
  width:100%;
  justify-content:flex-start;
}
.mz-item::after{display:none}
.mz-ic{
  width:24px;
  height:24px;
  display:flex;
  align-items:center;
  justify-content:center;
  opacity:.40;
}
.mz-item:active .mz-ic{
  opacity:1;
}
.mz-ic-dim{
  opacity:.40;
}
.mz-txt-lg{
  font-size:16px;
  line-height:1.6;
  font-weight:400;
  color:#e2e2e8;
  opacity:.70;
  letter-spacing:.02em;
}
.mz-item:active .mz-txt-lg{
  opacity:1;
}
.mz-txt-sm{
  font-size:13px;
  line-height:1.6;
  font-weight:400;
  color:#e2e2e8;
  opacity:.85;
}
</style>
