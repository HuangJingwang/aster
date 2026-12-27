# 独立润色与二次审校

使用 `practical-tech-writing`，读取 `style-guide.md`、`human-writing-audit.md` 与 `publication-checks.md`。以 10 月与 12 月上期文章为样本，采用客观、紧凑、面向开发者的表达。

- 初稿开头把重点概括成“回答了一个核心工程问题”，改为直接点出本周期多模态与全双工模型集中发布以及真实通话轮次与任务表现的差异。
- 将“并非同一配置”“领先不代表轮次稳健”等纠偏式对照句改写为直接陈述主体与边界（“各自对应独立配置”“高任务分与高抢话并存”）。
- 核查 AA 汇总表综合分由 1 位小数变为整数的原因：读取嵌在页面中的 `stsQualityIndexV2Score`，确认已有 22 个条目底分完全未变，因而在正文和 `changes.csv` 标记为显示取整，不计算增减。
- 核查 Speech Agent Arena 偏移原因：10 个新条目入池后全局 Bradley-Terry 重拟合导致无新样本条目（如 `Gemini 4 Live (High)` 757 样本）也移动 8 Elo，因此标记为 `pool_refit_with_new_entrants`，不作同模型涨跌。
- 核查可自托管与国内模型边界：`Fish Audio Realtime1-Mini` 需自研 `fish_omni` 运行时与外接流式 TTS，授权为 FACL v1.1（年总收入低于 50 万美元可免费商用）；`MiniCPM-o 5.5` 当前仅开放 API，权重、代码与部署文档标注为 coming soon。
- 补全 StepFun `stepaudio-3-realtime-preview` / `stepaudio-3-chat-preview` 于 2026 年 12 月 31 日（UTC+8）下线的迁移提醒，以及 `Qwen-Audio-3.1-Live` 与 `Qwen Audio 3.1 Realtime Flash` 的配置区分。

## 发布前核对

- 57 个 AA 条目、41 个 Arena 条目、652 条 `changes.csv`、17 条 `version-comparison.csv`、64 条 `cekura-s2s-benchmarks.csv` 与正文 4 张表通过 `verify-snapshot.py` 复算核验。
- 63 条既有 `public-content.json` 记录逐字段保持不变。
- 封面原图 1248 × 832（3:2 JPEG）已复制到 `apps/web/public/images/voice-model-comparison-20261227/cover.jpg`，标题 `VOICE MODELS` 与日期 `2026.12.14–12.27` 已逐字检查。
