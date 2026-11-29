# Voice 模型双周对比封面：2026-11-29

- 文章：`https://www.asterh.me/posts/voice-model-comparison-20261129`
- 生成方式：imagegen 技能和内置 image_gen，独立新图；未使用 CLI 或额外 API 凭据。
- 原图：`/Users/zqyl-kaifa/.codex/generated_images/01a192bc-2785-7dd2-bb96-c49dff93878a/exec-aa1de60e-ff88-487b-aa87-603da6cde6e4.png`
- 发布资产：`apps/web/public/images/voice-model-comparison-20261129/cover.png`
- 尺寸：1536 × 1024，3:2；对应当前阅读页 1.5 比例。
- 短标题／日期：`VOICE MODELS`、`2026.11.16–11.29`；生成后逐字检查。
- 图意：两条声流经过陶瓷转接结构，独立回路表示后台工作，抽象测量框表示评测口径变化。没有厂商标志、排行榜或伪造数据；仅为概念插画。

## 最终提示词

```text
Use case: stylized-concept. Original editorial cover for a developer's biweekly voice AI comparison, November 16–29, 2026. Landscape 3:2, 1536x1024 if possible. Restrained contemporary magazine illustration on warm ivory textured paper, ink navy type, muted cobalt and terracotta. New composition for this issue: two elegant parallel sculptural sound-wave ribbons pass across a central matte ceramic switching junction, with a smaller quiet looping ribbon beneath, representing continuous conversation and background work. Two subtly different abstract measuring frames sit behind the ribbons, without any tick labels, axes, numbers, or chart data, suggesting evaluation methods changing. Generous empty space, soft shadows, fine print grain, balanced geometry. Not the earlier cover with three upright apertures. Exact text only: large clean sans-serif 'VOICE MODELS', smaller '2026.11.16–11.29'. All text and main subject inside central 80% safe area, legible at thumbnail size. No logos, rankings, dashboard, invented metrics, robot heads, neon, watermark. This is a conceptual magazine illustration, not benchmark evidence. Opaque background.
```

## 独立润色与二次审校

读取 practical-tech-writing 的 style-guide、article-patterns、sincerelyplz-research-writing、human-writing-audit、publication-checks，并以用户要求的客观开发者博客及 10 月稿为准。初稿完成后另作一轮审校：

1. 开头原为“新版本、评测口径和动态评分分别记录”，没有交代本期差异；改为明确任务评测换版、Phonic 速度取舍和 Live 计费三个变化。
2. “评分估计的移动”表述抽象，改为“Elo 的变化伴随着样本变化”，紧接两期样本数和区间，保留不归因模型升级的边界。
3. “页面数据未完全同步”缺可核对实例；补 Qwen Audio 3.0 Flash 的 28.0% 与 35.9% 两处值，分别对应图表和汇总列，没有混算涨跌。
4. Phonic 表后原文笼统建议“保留旧版作对照”，改为任务得分增加同时多等 190 ms，明确选型代价；打断耗时单独说明，未等同首音。
5. 结尾减少重复的榜单局限，保留中文测试缺口和固定版本／后台配置的实际要求。Sophon 自测明确归属厂商。

表格数据与初稿保持一致；脚本复算全部可比差值、相对变化、价格秒转分钟和 190 ms 换算，核对六项 Elo 两期置信区间重叠。新版本不归入同模型环比，口径和环境待核实项不生成箭头。

## 页面验收

本地生产构建使用本机 Chrome 窗口验收：桌面浅色／深色、390 × 844 手机预览浅色／深色。封面文字、日期和主体均完整。当前阅读页规定每个表格单元格最小宽度 115 px，四列超出手机正文宽度；保留既有 overflow-x:auto 行为并在正文补充横向阅读提示，未修改站点布局。原生自动化未成功验证手机表格的横向手势，不宣称四列同屏。关闭了临时设备预览。
