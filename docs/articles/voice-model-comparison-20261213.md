# 2026 年 12 月 Voice 模型对比（11.30—12.13）

本期覆盖 2026 年 11 月 30 日至 12 月 13 日，与 11 月 29 日快照对照。新增材料包括 Gemini 4 Live、Higgs Realtime 1.5、LingX-Live-1，以及 MOSS-Live 的评测和几组可部署模型。完整附件保留 49 个榜单条目、31 个 Arena 条目及来源查询时间。

## 能力、延迟和成本

以下摘自 [Artificial Analysis（AA）](https://artificialanalysis.ai/speech-to-speech)，查询日为 12 月 13 日。BBA 是语音推理准确率；首音时间与成本均按 AA 的 BBA 测试口径，成本包含该测试产生的输出，折算到每小时输入音频。应用预算还需按实际对话的输入输出比例计算。横线表示未公开。

| 模型／配置 | BBA % ↑ | 首音 s ↓ | 成本 $/h ↓ |
| --- | ---: | ---: | ---: |
| Ming-3.0-audio-flash | 99.8 | 1.12 | — |
| StepAudio 3 Realtime | 99.7 | 8.83 | — |
| Phonic 1.1 High | 99.5 | 0.80 | 4.20 |
| Qwen Audio 3.0 Realtime Plus | 99.2 | 1.54 | 4.42 |
| Eleven Realtime v1 Max | 98.8 | 0.57 | 4.80 |
| Grok Voice 3.0 | 98.5 | 0.81 | 4.80 |
| Gemini 4 Live High | 97.9 | 0.41 | 4.15 |
| GPT-Live-1 Astra, medium | 90.1 | 1.34 | 5.83 |

接近的推理成绩并不对应接近的响应速度。StepAudio 3 的 BBA 达到 99.7%，首音仍需 8.83 s。若产品要求迅速接话，单看推理排名会遗漏这一等待成本。

Google 在 [12 月 2 日发布 Gemini 4 Live](https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-4-live-gemini-4-live-translate/)。下面比较同一份 12 月 13 日 AA 快照中的两个版本，均为 High 档。箭头表示新旧版本的数值方向；同模型环比另列。

| 指标 | 3.8 Extended Thinking | 4 Live | 变化 |
| --- | ---: | ---: | --- |
| BBA，越高越好 | 97.7% | 97.9% | ↑ 0.2 个百分点 |
| 首音，越低越好 | 1.35 s | 0.41 s | ↓ 940 ms（改善） |
| 测试成本，越低越好 | $3.50/h | $4.15/h | ↑ $0.65/h，+18.6%（增加） |

主要收益是首音缩短，代价是测试成本增加。BBA 只有 0.2 个百分点的差距，公开表格未给这两个成绩的置信区间，不足以据此宣称推理能力显著提升。

## 同模型较上期变化：本期暂停部分涨跌判断

AA 的 [12 月方法更新](https://artificialanalysis.ai/methodology/speech-to-speech-benchmarking)将综合分升级到 v2.1：任务能力改用 τ-Voice 2.0，Arena 分数和任务成功率重新拟合。BBA 结果不变。综合分、Elo 和成功率暂不计算跨期增减。

下表来自两期 [Speech Agent Arena](https://artificialanalysis.ai/speech-to-speech/arena)，查询日分别为 11 月 29 日与 12 月 13 日，单位为 Elo，通常越高越好。

| 模型／配置 | 上期 | 本期 | 变化 |
| --- | ---: | ---: | --- |
| GPT-Live-1 Astra, medium | 1013 | 965 | 重拟合，暂不比较 |
| GPT-Live-1 Sol, low | 1022 | 987 | 重拟合，暂不比较 |
| GPT-Realtime-2 High | 908 | 955 | 重拟合，暂不比较 |
| Qwen Audio 3.0 Realtime Plus | 816 | 826 | 重拟合，暂不比较 |

这些行既有数值上移，也有下移，不能写成某家升级、某家退步。以 Astra 为例，样本数从 675 增至 1,418，两期 Elo 的 95% 区间分别为 987–1039、947–984；即使区间不重叠，也不能越过本期重拟合的口径差异解释原因。区间、样本数和不可比原因均保留在附件中。

AA 汇总表的 Agentic Performance 与页面内 τ-Voice 2.0 组件仍有不同数值。本期分别保存，不据此拼接任务榜。[DIAL](https://research.withdavid.ai/blog/dial) 本次获取的页面未返回有效分数行，因此没有补写新的 DIAL 排名。

已匹配的 BBA 和首音数据在公开精度下持平。另有 Deepslate Opal 的成本显示从 $6.48/h 变为 $1.32/h，但[官方文档](https://docs.deepslate.eu/opal)同时列出 v2.1 和 v3.0 Preview，AA 未固定版本及计费条件，本期只记录数值，不认定降价。

## 全双工自测与工作流评测

[MOSS-Live 官方仓库](https://github.com/OpenMOSS/MOSS-Live)公布了含豆包、Qwen、OpenAI 的对照。下表为其团队自测，查询日为 12 月 13 日；接话与打断后响应来自 FDB v1，对旁人讲话的响应率来自 FDB v1.5，三列均越低越好。

| 模型（沿用来源名称） | 接话 s ↓ | 打断后响应 s ↓ | 旁人讲话响应率 % ↓ |
| --- | ---: | ---: | ---: |
| MOSS-Live | 1.14 | 1.38 | 2.00 |
| GPT Realtime 2.1 | 1.50 | 1.26 | 72.00 |
| GPT-Live-1 | 0.78 | 1.04 | 68.00 |
| Doubao SeedDuplex | 1.86 | 1.73 | 75.00 |
| Qwen Audio 3.0 Plus | 1.59 | 1.62 | 88.00 |
| Qwen Audio 3.0 Flash | 1.36 | 1.49 | 86.00 |

MOSS 的接话速度落后于 GPT-Live-1，但对旁人讲话的误响应更少。两种取舍分别影响等待感和多人环境中的误打断。“打断后响应”计时到新回应出现；停声耗时需单独测量。来源未固定所有 API 快照与推理档位，也没有提供统一中文分项，不能将这些简称与 AA 条目直接合并。

另一组新增资料是 12 月 7 日提交的 [Cekura Bench 论文](https://arxiv.org/abs/2612.12131)。它在 82 个场景、2,952 通电话上比较 11 个实时配置和一套级联方案，以三次都成功的 pass³ 衡量稳定性。给电话号码中间插入三秒停顿后，36 次测试中有 16 次向工具提交了错误号码，说明对话流畅与参数正确需要分别验收。

[Cekura 的更新日志](https://benchmarks.cekura.ai/governance)也记录了 12 月 7 日对打断评分的修订：根据原录音重新评分，没有增加新通话。Fish Audio 从 4.71 变为 4.83，属于评分规则变化，不能解释成模型近期变强。论文发布日期、实际测试日期和分数重算日期应分别保留。

## 新版本与部署选择

**托管服务。** [Higgs Realtime 1.5](https://www.boson.ai/blog/higgs-realtime-1-5)于 12 月 3 日替换 v1，增加后台工具调用；Boson 自报 BBA 测试成本为 $0.40/小时输入音频，尚未经 AA 核验，因此不放进前面的第三方对比表。它与独立技术预览 Higgs Realtime Duplex 仍是两个产品。[LingX-Live-1](https://lingx.cn/live.html)进入 AA 汇总表，全双工成绩为 98.8%；BBA 与首音栏尚缺数据，暂时无法完成能力、延迟、成本三项对照。

**可部署模型。** [Sophon v2 29B](https://huggingface.co/adventists-ai/Sophon-Realtime-v2-29B)列出全精度 80 GB、4-bit 32 GB 和约 23 GB Apple Silicon 的部署方案。[AmphionLive](https://arxiv.org/html/2612.13684v1)开放 0.6B 至 9B 多档模型，9B 自测打断停声为 0.99 s，但对旁人讲话、背景讲话的响应率仍达 88% 和 80%。这些限制关系到嘈杂环境的可用性，不能只看参数规模和首音。

[Salesforce SOV-Omni-1-Mini](https://huggingface.co/salesforce-sovereign-intelligence/SOV-Omni-1-Mini)是 31.4B 开放权重模型，支持英语语音输入，输出文字或工具调用，需要另接 TTS。它的语音理解成绩可以参考，完整对话延迟还要加入合成和播放链路。

本期另一个直接影响接入的变化是 [ElevenAgents 于 11 月 30 日将默认 ASR 改为 Scribe v3 Live](https://elevenlabs.io/docs/changelog)。复测托管 Agent 时，应保存 ASR、LLM、TTS 和轮次配置；服务名称相同不保证内部链路相同。

本期可确认的进展集中在更短的首音、后台工具执行和更多本地部署选择。中文连续对话、打断停声和多人干扰仍缺少覆盖各家的同口径独立结果，接入测试应分别记录这些指标。

完整数据：[49 个模型条目](/downloads/voice-models/2026-12-13/speech-to-speech.csv)、[Arena 与置信区间](/downloads/voice-models/2026-12-13/speech-agent-arena.csv)、[同模型变化明细](/downloads/voice-models/2026-12-13/changes.csv)、[版本对照](/downloads/voice-models/2026-12-13/version-comparison.csv)、[MOSS 自测明细](/downloads/voice-models/2026-12-13/moss-self-evaluation.csv)、[来源与口径说明](/downloads/voice-models/2026-12-13/README.md)。手机端可横向查看表格右侧各列。
