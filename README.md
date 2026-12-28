# 星轨计划·北京 官网

星轨计划·北京（StarTrack Beijing）官方网站，部署于 GitHub Pages：
https://next-beijing-prism.github.io/website/

## 页面

| 页面 | 内容 |
| --- | --- |
| `index.html` | 首页：Hero、功能、截图、线路数据、下载、更新日志预览 |
| `features.html` | 功能详解 + 六套主题皮肤实验室 |
| `gallery.html` | 实机截图（可筛选、灯箱放大、滑动切换） |
| `lines.html` | 线路探索（搜索 / 分类筛选 / 收藏 / 详情） |
| `tools.html` | 网页版出行工具（票价估算、行程估时、末班车倒计时、随机漫游） |
| `download.html` | 正式版下载、安装指南、版本检查、FAQ |
| `changelog.html` | 更新日志（可筛选搜索） |
| `about.html` | 关于、数据来源与 FAQ |
| `404.html` | 未找到页面 |

## 特性

- 纯静态 HTML / CSS / JS，无构建步骤，GitHub Pages 直接部署
- 深色 / 浅色模式（跟随系统，可手动切换并记忆）
- Ctrl+K 全站命令面板、Toast 提示、回到顶部、分享与 PWA 离线缓存
- 滚动显现、数字滚动、卡片聚光与倾斜、磁吸按钮、页面过渡等动画细节
- 尊重 `prefers-reduced-motion`，键盘可达，移动端适配

## 本地预览

```bash
python3 -m http.server 8000
# 打开 http://localhost:8000
```

## 许可

官网源码采用 MIT 许可协议，见 [LICENSE](LICENSE)。
