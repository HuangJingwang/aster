# Voice 模型对比：2026-11-30—2026-12-13

研究截止日：2026-12-13，Asia/Shanghai。对照快照：[2026-11-29](../2026-11-29/README.md)。实际 HTTP 查询时间以各文件的 `queried_at` 为准，不能把查询日期当成模型发布日期或历史实测日期。

## 文件

- [speech-to-speech.csv](speech-to-speech.csv)：AA 汇总表 49 行，保留原始显示精度与缺失值。
- [speech-agent-arena.csv](speech-agent-arena.csv)：31 行，含样本量、Elo 与成功率的 95% 区间。
- [changes.csv](changes.csv)：556 项新旧观察值、快照引用、实际查询时间、身份标识、单位、方向与可比性。相对差值用百分数表示。
- [version-comparison.csv](version-comparison.csv)：同一当前快照下 Gemini 3.8 Extended Thinking High 与 Gemini 4 Live High 的版本对照，不是同模型环比。
- [moss-self-evaluation.csv](moss-self-evaluation.csv)：MOSS 团队公布的六模型自测，完整指标与来源；不视为独立第三方或统一中文排名。
- [aa-public-components.json](aa-public-components.json)：AA 页面公开载荷中的组件数据，原样单独保存。没有当成已渲染的交互图表数值。
- [source-tables.json](source-tables.json)：来源 URL、查询时间、响应摘要散列与 AA/Arena/MOSS 数值表。
- [source-coverage.csv](source-coverage.csv)：厂商、论文和评测平台的覆盖及未采用原因。
- [supplemental.json](supplemental.json)：厂商自测、部署条件和 Cekura 的补充事实。
- [manifest.json](manifest.json)：研究区间、数量和关键限制。
- [verify-snapshot.py](verify-snapshot.py)：在仓库内运行，复算差值、检查正文四表、图片尺寸、路径和文章 schema。

## 本期口径

AA 在 12 月将综合分更新到 v2.1，以 τ-Voice 2.0 替换 1.0，并重新拟合 Arena 组件。综合分、Elo、任务成功率暂不计算跨期增减；未对上期重算。精确模型名称及推理档位匹配后，其余同口径项才比较。BBA、首音公开显示值持平只表示该精度下没有变化，不证明服务内部没有更新。

AA 汇总表的 Agentic Performance 与公开载荷中的 `tau3Voice` 数值不同。例如 Gemini 4 Live High 汇总为 75.0%，组件为 79.3333；两者各自保存，未取其一冒充另一指标。正文不使用该冲突列排名。

AA 成本列按 BBA 子集折算到每小时输入音频，含测试产生的输出费用；它不同于 API 输入单价，也不是中文应用账单。原始 0.00 保留但不解释为免费。Deepslate Opal 的 $6.48→$1.32 因版本及计费条件未固定，标记 configuration_unverified，不计算降价比例。

箭头仅表示数值方向。成功率差用“个百分点”，Elo 用“Elo”；延迟、成本越低通常越好。缺失留空、新增或未列单独标记。没有把模型换代、不同推理档位或供应商自测合并进同模型环比。

MOSS 的打断后响应耗时计到新回应，不等于停声时间。Amphion 的 0.99 s 则是厂商报告的停声延迟。不同测试不横向相减。Cekura 的 12 月重评分复用旧录音，不代表新模型实测。

DIAL 获取到的分数表为空，未补写排名。国内外完整统一中文对话榜仍缺可核验数据。GitHub 上有介绍页也不等同模型权重已开放。

不包含完整第三方文章或录音。本文封面是概念插画，不是评测证据。
