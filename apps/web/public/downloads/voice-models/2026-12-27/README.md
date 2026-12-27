# Voice 模型对比：2026-12-14—2026-12-27

研究截止日：2026-12-27，Asia/Shanghai。对照快照：[2026-12-13](../2026-12-13/README.md)。实际 HTTP 查询时间以各文件的 `queried_at` 为准，不把查询日期当成模型发布日期或历史实测日期。

## 文件

- [speech-to-speech.csv](speech-to-speech.csv)：AA 汇总表 57 行（较上期新增 8 行），保留原始显示精度与缺失值。
- [speech-agent-arena.csv](speech-agent-arena.csv)：41 行（较上期新增 10 行），含样本量、Elo 与成功率的 95% 区间。
- [changes.csv](changes.csv)：652 项新旧观察值、快照引用、实际查询时间、身份标识、单位、方向与可比性。
- [version-comparison.csv](version-comparison.csv)：同一当前快照下同厂商版本/档位对照（OpenAI GPT-Live-1 vs 1.2、Google Gemini 4 Live vs Live 1 vs Live Duplex 1、Qwen Audio 3.0 vs 3.1 Flash、Amazon Nova 2.0 vs 2.5 Sonic），不是同模型环比。
- [cekura-s2s-benchmarks.csv](cekura-s2s-benchmarks.csv)：Cekura 12 月 21–24 日发布的 CK-STS-Index v1.0、CK-Task v1.0、CK-Turn v2.0 与 CK-EQ v1.0 实测数据。
- [aa-public-components.json](aa-public-components.json)：AA 页面公开载荷中的 41 个组件条目，原样单独保存。
- [source-tables.json](source-tables.json)：AA 与 Arena 查询时间戳、HTTP 状态与响应散列。
- [source-coverage.csv](source-coverage.csv)：22 个厂商、论文和评测来源的核查状态与口径说明。
- [supplemental.json](supplemental.json)：OpenAI、Google、Meta、Thinking Machines、Fish Audio、MiniCPM、StepFun、ElevenLabs、Boson AI 与 Cekura 补充事实。
- [manifest.json](manifest.json)：研究区间、条数和关键限制。
- [verify-snapshot.py](verify-snapshot.py)：在仓库内运行，复算差值、检查正文表格、图片尺寸、附件路径与文章 schema。

## 本期口径

- AA 汇总表显示精度由 1 位小数改为整数（`86.6 -> 87`），但嵌入载荷 `stsQualityIndexV2Score` 对已有模型保持不变；因此综合分不计算跨期增减。
- Speech Agent Arena 由 31 项扩至 41 项，全局 Bradley-Terry Elo 围绕锚点 `GPT-Realtime-1.5 = 1000` 重拟合，连样本未增加的条目（如 Gemini 4 Live High、Phonic 1.1 High）也下降 8 Elo；因此 Elo 标为 `pool_refit_with_new_entrants`，不计算同模型环比。
- `Qwen Audio 3.0 Realtime Flash` 在 AA 汇总表的 BBA 成本由 `$4.77/h` 变为 `$0.59/h`（`↓ $4.18/h，-87.6%`）；Alibaba Cloud Model Studio 当前国际站报价中 3.0 Flash 与 3.1 Flash 的单价一致（文本/音频输入 `$0.23/$0.93`、输出 `$0.70/$1.87` 每百万 tokens）。
- Cekura CK-Turn v2.0 采用 90 通真实客服通话片段，官方明确与 v1.0 不可跨版本直接相减。
- MiniCPM-o 5.5 于 12 月 23 日开放 API，仓库标明权重、代码与部署指南“coming soon”，不归类为已开放权重可自托管模型。
