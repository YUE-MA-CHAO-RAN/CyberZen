# Cyber Zen 项目交接摘要 (2026-12-26) - 补充完善版

## **1. 项目定位 (Core Intent)**
- **定位**：赛博禅意 (Cyber Zen) / 极简主义风格的个人沉浸式精神空间。
- **核心场景**：阅读 (沉浸输入)、日记 (沉淀输出)、小笺 (轻量捕捉)、专注 (白噪音氛围)。
- **设计语言**：玻璃拟态 (Glassmorphism)、渐变封面、低对比度幽灵文字、高留白、非打扰式交互。

## **2. 已完成的关键改动 (Milestones)**

### **A. 书库与 UI 优化**
- **布局重构**：书库页 (`myBooks.vue`) 从列表改为 3/4 比例网格书架，默认一行 3 本。
- **列表性能与兼容**：舍弃 `scroll-view`，改用 **页面原生滚动** + `onPullDownRefresh`。彻底解决了 Android 环境下“滚到底部无法回拉”的顽疾。
- **书架功能**：
    - **置顶**：通过 `updated_at` 和 `created_at` 自动识别并打上“最近阅读”/“最近导入”标签。
    - **搜索**：新增本地实时过滤搜索框。
- **视觉调整**：导航栏由 `fixed` 改为 `relative` 随屏滚动，上移了顶部间距 (safe-area + 4px)。

### **B. 导入功能重构 (最稳方案)**
- **技术选型**：由于 Vue 直接读取文件在 Android 下兼容性碎裂，最终收敛为 **WebView 静态页方案** (`reading-import.html`)。
- **解析算法 (txt_indexer.js)**：
    - **空格判据**：核心识别逻辑改为 `数字/中文数字 + 章/回 + 空格 + 标题`。
    - **主风格自适应**：智能统计全书“章”与“回”的占比，自动忽略掉极少数的误判风格。
    - **强过滤**：有效拦截了 `1. 一回来...` 这类数字列表及以句号/问号结尾的正文句子。

### **C. 首页 (home.vue) 真实化**
- **数据绑定**：日记时间实时更新；阅读卡片实时显示“最近阅读书名”及“剩余 X 章”。
- **视觉提亮**：调亮了幽灵背景字 (`.mz-card-ghost`) 和 Meta 文字，提升暗色模式下的可读性。

### **D. 环境与版本控制**
- **Git**：初始化仓库，配置了 GitHub 远端。
- **SSH over 443**：针对 22 端口封锁环境，已在 `~/.ssh/config` 配置映射，确保 `git push` 可用。

## **3. 核心交接点：避坑建议 (Internal Notes)**

### **A. 样式与布局**
- **滚动冲突**：在 Android App 端，尽量避免在 `scroll-view` 里嵌套复杂 flex 布局或原生 `button`，这会导致滚动锁死。目前书库页已改原生滚动，若其他页出现类似问题，请效仿。
- **背景层**：`MzBackground.vue` 已添加 `pointer-events: none`，防止其固定层拦截掉内容层的滑动事件。

### **B. 导入逻辑**
- **不要轻易删掉 `reading-import.html`**：它是目前 Android 端唯一能稳定拿到真实文件流并解析章节的入口。
- **编码处理**：目前支持 UTF-8/GBK 自动检测，若用户反馈乱码，重点排查 `txt_indexer.js` 的 `detectEncoding` 函数。

## **4. 后续 Roadmap (待办建议)**

### **A. “小笺”功能 (碎片化记录)**
- **建议形态**：不要做成一级 Tab，建议作为 `MzFAB` (右下角加号) 的点击响应。
- **功能定位**：仅限 140 字以内的纯文本捕捉，作为日记的预备碎片。

### **B. 阅读器增强**
- **目录居中**：目前目录点击后可能无法在列表中间定位，需优化滚动偏移计算。
- **进度精度**：仿真翻页模式下的进度计算目前基于字符偏移，重入时可能存在 1% 左右的漂移，需进一步对齐 `state.simPage`。

### **C. 仓库管理**
- **Git LFS**：必须尽快处理 `static/video/窗外新雨.mp4`，否则仓库体积会迅速膨胀导致推送失败。

## **5. 关键文件索引**
- [myBooks.vue](file:///d:/code/Cyber%20Zen/Cyber%20Zen/pages/mobile/myBooks.vue)：书库主逻辑、原生滚动。
- [txt_indexer.js](file:///d:/code/Cyber%20Zen/Cyber%20Zen/static/reading/txt_indexer.js)：章节解析核心算法。
- [home.vue](file:///d:/code/Cyber%20Zen/Cyber%20Zen/pages/mobile/home.vue)：首页及数据绑定。
- [reading-import.html](file:///d:/code/Cyber%20Zen/Cyber%20Zen/static/reading-import.html)：Android 专用导入页。
