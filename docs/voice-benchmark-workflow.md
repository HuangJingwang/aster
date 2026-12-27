# Voice Benchmark 双周更新与校验工作流

`/voice-benchmark`（中文 Voice AI 评测基准站）的数据源位于 `apps/web/content/voice-benchmark/snapshots.json`，每一期都与博客已发布的双周《Voice 模型对比》文章及 `apps/web/public/downloads/voice-models/<editionId>/` 原始数据附件一一对应。

## 数据契约与口径原则

1. **零编造原则**：所有指标必须有可追溯的原始公开来源（Artificial Analysis、Speech Agent Arena、论文或厂商官方发布）。来源未提供的指标一律写 `null`（前端展示为 `—`）。
2. **不误判 `$0.00` 占位值**：AA 汇总表中的 `$0.00` 若未确认是否真实免费，必须将 `costUsdPerHour` 存为 `null` 并在 `notes` 中注明，避免误入帕累托低成本前沿。
3. **跨期可比性显式标记**：如遇第三方榜单升级评分公式或全量重拟合（如 2026-12-13 的 AA v2.1 与 Arena 重拟合），务必在当期 `comparabilityNotice` 中写明边界，页面会自动显示口径警示并暂停对应指标的跨期涨跌徽章。
4. **公网身份与脱敏要求**：新增任何描述、来源链接或注释前，确认不包含私有环境信息，并通过 `npm run ops:public-identity-guard`。

## 日常命令

### 1. 校验数据结构、期数递增与文章关联

```bash
npm run benchmark:validate
```

该命令会调用 `scripts/sync-voice-benchmark.mjs --validate`，检查：

- `schemaVersion` 与 `methodology` 完整性；
- `editions` 的 `editionId`（`YYYY-MM-DD`）严格单调递增；
- 每期 `articleSlug` 均真实存在于 `apps/web/content/public-content.json`；
- 同一期内不存在重复模型 `id`，`track` / `deployment` / `evidenceTier` / `sourceUrl` 合法；
- 所有数值指标非负且有限，不存在未核实的 `costUsdPerHour: 0`。

### 2. 输出最新一期 vs 上一期变化摘要

```bash
npm run benchmark:summary
# 或输出结构化 JSON 供双周自动化流水线读取：
node scripts/sync-voice-benchmark.mjs --summary --json
```

适合直接串联进双周自动调研流程（如 `voice-model-biweekly`）：在更新完 `snapshots.json` 后自动生成 Markdown 摘要，供周报/双周文章与 PR 说明复用。

### 3. 快速生成新一期草稿脚手架

```bash
# 仅在终端预览 JSON 草稿（不改写文件）：
node scripts/sync-voice-benchmark.mjs --scaffold-edition 2026-12-27 --period "2026.12.14 — 12.27"

# 确认无误后直接追加写入 snapshots.json：
node scripts/sync-voice-benchmark.mjs --scaffold-edition 2026-12-27 --period "2026.12.14 — 12.27" --write
```

## 与双周自动调研衔接的标准步骤

1. 在本地或自动化任务中完成当期 AA / Arena / 厂商公告采集，落盘原始 CSV/JSON 至 `apps/web/public/downloads/voice-models/<YYYY-MM-DD>/`。
2. 在 `apps/web/content/public-content.json` 发布当期《Voice 模型对比》文章（记录 `slug`）。
3. 运行 `--scaffold-edition <YYYY-MM-DD> --article-slug <slug> --write` 生成新一期骨架，填入当期实测指标、新增模型与 `comparabilityNotice`。
4. 运行 `npm run benchmark:validate` 与 `npm run benchmark:summary` 复核无误。
5. 运行 `npm test && npm run typecheck && npm run build` 后提交发布。
