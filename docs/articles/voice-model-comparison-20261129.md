本期覆盖 **2026 年 11 月 16—29 日**，查询日为 11 月 29 日，对照 11 月 15 日快照。公开资料中新增了 Phonic 1.1、GPT-Live-1.1 和 Qwen-Audio-3.1-Live；AA 汇总表收录 46 个配置，Speech Agent Arena 收录 32 个条目。本期变化集中在任务评测换版、新模型的速度取舍，以及 Live 接口计费。完整型号和原始数据见文末附件。

## 同模型较上期变化

*手机端可横向查看表格右侧的变化列。*

下面比较 [Speech Agent Arena](https://artificialanalysis.ai/speech-to-speech/arena) 的公开 Elo，**越高越好**。两列日期分别为 11 月 15 日、11 月 29 日。表内 Qwen 3.0 指 Audio Realtime；Qwen3.5 指 Omni Realtime；GPT-Live-1 为原版本，未合并 1.1。

| 模型／配置 | 上期 | 本期 | 变化 |
| --- | ---: | ---: | --- |
| Qwen 3.0 Flash | 858 | 876 | ↑ 18 Elo |
| Qwen 3.0 Plus | 798 | 816 | ↑ 18 Elo |
| Eleven v1 Max | 990 | 1000 | ↑ 10 Elo |
| Qwen3.5 Plus | 843 | 822 | ↓ 21 Elo |
| GPT-Live-1 Sol low | 1037 | 1022 | ↓ 15 Elo |
| GPT-Live-1 Astra medium | 1027 | 1013 | ↓ 14 Elo |

Elo 的变化伴随着样本变化。例如 Qwen 3.0 Flash 的出场数从 293 变为 302，本期 95% 区间为 843—910；GPT-Live-1 Sol low 从 773 变为 721，区间为 996—1048。上表各项的两期区间均重叠，当前对手集合、样本数量也发生变化，因此不将箭头标成确定的能力改善或退步。

Cartesia Managed Agents 仍为 1111 Elo；新列出的 ElevenLabs Agents October 2026 为 1098。它们是完整 Agent 服务，后端模型和语音组件会影响成绩。上期未注明月份的 ElevenLabs 服务不与本期 July／October 条目强行合并。样本、区间、未列条目及全部差异保存在附件。

## 任务评测增加 2.0，Phonic 新版本有速度取舍

[AA 方法说明](https://artificialanalysis.ai/methodology/speech-to-speech-benchmarking)已将 τ-Voice 1.0 与 2.0 分开。2.0 使用航空、零售、电信各 50 个英语任务，汇总 3 次试验；模拟用户改用 GPT-5.5 low。GPT-Live 还使用实时模拟用户和额外的后台委派提示。**两代任务分数暂不计算环比，GPT-Live 的模拟用户配置也需要单独看待。**

本次查询中，默认 2.0 图表与页面底部汇总表使用了不同的任务数值。例如 Qwen Audio 3.0 Flash 在图表中为 28.0%，汇总列仍为 35.9%；综合分在两处的显示值也不同。附件分别保存图表与汇总列，本期不据此计算综合分涨跌。2.0 图表中，Phonic 1.1 High 为 87.1%，GPT-Live-1 Astra medium 为 80.4%；这些新口径结果从本期开始留存。

Phonic 在 [11 月 23 日公告](https://test.phonic.ai/blog/phonic-1-1)中发布 1.1。以下是 **11 月 29 日同次查询的新旧版本对照**，两者均为 High，来源为 [AA](https://artificialanalysis.ai/speech-to-speech)，差值只描述版本差异。BBA、任务完成率越高越好；首音、成本越低越好。

| 指标 | Phonic 1 | Phonic 1.1 | 版本差异 |
| --- | ---: | ---: | --- |
| BBA（%） | 98.9 | 99.5 | ↑ 0.6 个百分点 |
| τ-Voice 2.0（%） | 85.6 | 87.1 | ↑ 1.5 个百分点 |
| 首音（s） | 0.61 | 0.80 | ↑ 190 ms，变慢 |
| 成本（美元／输入小时） | 4.20 | 4.20 | — 持平 |

成本按固定 BBA 子集的输入音频时长归一化，持平仅指公开精度。新版本增加了任务得分，也增加了首音等待；对接话速度敏感的应用，需要把这 190 ms 纳入版本选择。该表没有打断后停声耗时，打断表现仍需单测。

## GPT-Live 与 Qwen Live：按会话时长计费

[OpenAI 于 11 月 19 日发布 GPT-Live-1.1](https://developers.openai.com/api/docs/changelog)，更新多语言发音、口音一致性和转写，并为 Live-1／1.1 的 WebRTC 会话加入待机配置。[Qwen 于 11 月 23 日发布 Audio-3.1-Live](https://docs.qwencloud.com/changelog/models)：Client 模式由应用处理任务，Responses 模式调用指定后台模型，前台语音可继续交流。

两家都单独计算后台模型费用。下面仅列前台会话价格，查询日为 11 月 29 日；Qwen 的每秒价格乘以 60 换算，不能与前面的 BBA 测试成本直接混排。[OpenAI 模型页](https://developers.openai.com/api/docs/models/gpt-live-1.1) · [Qwen 模型页](https://docs.qwencloud.com/models/qwen-audio-3-1-live)

| 服务／区域 | 状态 | 美元／分钟 |
| --- | --- | ---: |
| GPT-Live-1.1 | 活跃 | 0.05 |
| GPT-Live-1.1 | WebRTC 待机 | 0.02 |
| Qwen 3.1 Live／新加坡 | 连接期间 | 0.04260 |
| Qwen 3.1 Live／北京 | 连接期间 | 0.02826 |

Qwen 每次连接最低计费 3 秒，静默和空闲时间仍计费。OpenAI 待机保持连接并暂停推理，唤醒后短句的首次响应可能更慢。长时间挂线的应用需要同时测活跃比例、唤醒延迟和后台调用成本。[待机会话说明](https://developers.openai.com/api/docs/guides/live-conversations#managing-idle-sessions)

当前 AA 仍列 GPT-Live-1 与 Qwen Audio 3.0，未提供上述两个新版本的完整成绩。已有版本的 Elo、首音和任务成绩继续归属原版本。

## 可部署模型与中文覆盖

Sophon-Realtime v1 的[官方模型卡](https://huggingface.co/adventists-ai/Sophon-Realtime-v1)更新了单用户首音数据。以下是两期公告值，单位为秒，越低越好；查询日期仍为 11 月 15 日、29 日。

| 配置 | 上期 | 本期 | 变化 |
| --- | ---: | ---: | --- |
| Tag | 约 0.6 | 约 0.45 | 条件待核对 |
| Flash | 0.31 | 0.22 | 条件待核对 |
| E2E | 约 0.25 | 约 0.25 | 条件待核对 |

页面同时更新了推理服务与并发说明，两期缺少可严格对应的硬件、引擎版本和测量边界，因此暂不计算降幅。中文非语言发声 F1 仍列 Tag 0.86、Flash 0.77、E2E 0.85。这是厂商针对笑、叹气等声音的自测，不能补足中文真人偏好的独立对照。

本期补录两项部署候选：[Ming-3.0-audio-flash](https://huggingface.co/inclusionAI/Ming-3.0-audio-flash)提供 MIT 权重和可选语音输出，本次进入 AA 汇总快照；[Haru-4B](https://huggingface.co/higurashi-ai/Haru-4B)提供 Apache-2.0 权重，官方示例约需 12 GB 显存，属于研究用预训练基础模型。Haru 的[发布日期为 11 月 13 日](https://blog.higurashi.ai/melte/haru4b/)，这里记为补录，不算本期发布。

其他厂商的核验结果留在来源附件。ElevenLabs 在 [11 月 17 日](https://elevenlabs.io/docs/changelog/2026/11/17)把自助及 Business 套餐的实时转写定价列为 0.22 美元／音频小时，属于转写组件费用；Google、Grok、Amazon、Cartesia、StepFun、MiniCPM 的已检查来源没有补出可用于本期同模型性能环比的新测试。

[DIAL](https://research.withdavid.ai/blog/dial)已显示 v1.2 入口，但本次动态成绩行未能加载，未引用排名。豆包当前接口与 Qwen、OpenAI 的统一中文接话、打断和偏好对照仍未核实；[DuplexAct-Bench](https://arxiv.org/abs/2609.39446)的双语结果可作行为测试参考，其版本集合需要逐项匹配。

本期可直接用于选型的变化，是 Phonic 新版本的任务／速度取舍，以及两家 Live 接口的会话计费方式。中文接话、打断和真人偏好仍缺覆盖当前主要版本的统一测试。接入时保留版本、推理档位和后台配置，才能把实际体验与后续快照对应起来。

## 数据附件

- [快照说明与来源范围](/downloads/voice-models/2026-11-29/README.md)
- [46 个模型配置](/downloads/voice-models/2026-11-29/speech-to-speech.csv) · [32 个 Arena 条目及区间](/downloads/voice-models/2026-11-29/speech-agent-arena.csv)
- [τ-Voice 2.0 图表数据](/downloads/voice-models/2026-11-29/tau-voice-2.csv) · [逐项变化记录](/downloads/voice-models/2026-11-29/changes.csv)
- [厂商自测与价格](/downloads/voice-models/2026-11-29/supplemental.json) · [完整来源核验](/downloads/voice-models/2026-11-29/sources.json)
- [上期快照](/downloads/voice-models/2026-11-15/README.md)
