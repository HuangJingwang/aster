import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import {
  buildWikiDatasetFromLocalVault,
  findWikiLeaks,
  parseVaultMarkdown,
  validateWikiDataset,
} from './sync-wiki.mjs';

test('parseVaultMarkdown separates frontmatter, AUTO body, and HUMAN notes cleanly', () => {
  const sample = `---
id: "concept/voice-agent"
slug: "voice-agent"
title: "Voice Agent 实时语音"
description: "实时语音助手怎么搭"
domain: "ai-agent"
tags: ["Voice Agent", "Mina"]
sources_count: 2
source_latest_at: "2026-12-27"
provenance:
  - source_id: "aster:voice-post"
    title: "实时语音拆解"
    date: "2026-12-20"
    kind: "aster_post"
---

<!-- WIKI:AUTO:START -->
# Voice Agent 实时语音

实时语音助手怎么搭

## 核心要点

- 要点 A，见 [[pattern/bg-split|前后台拆开跑]]
<!-- WIKI:AUTO:END -->

<!-- WIKI:HUMAN:START -->
我自己的理解：唤醒缓冲很关键。
<!-- WIKI:HUMAN:END -->`;

  const parsed = parseVaultMarkdown(sample);
  assert.equal(parsed.meta.id, 'concept/voice-agent');
  assert.deepEqual(parsed.meta.tags, ['Voice Agent', 'Mina']);
  assert.equal(parsed.meta.provenance.length, 1);
  assert.equal(parsed.meta.provenance[0].source_id, 'aster:voice-post');
  assert.match(parsed.autoMarkdown, /要点 A/);
  assert.equal(parsed.humanNotes, '我自己的理解：唤醒缓冲很关键。');
});

test('findWikiLeaks flags private IPs, internal domains, tokens, and local paths', () => {
  const leaks = findWikiLeaks(
    'Token Bearer abcdefghijklmnop123456 at http://10.0.0.8 and https://api.secret.corp and /Users/alice/work',
  );
  const rules = new Set(leaks.map((l) => l.rule));
  assert.ok(rules.has('bearer-or-api-secret'));
  assert.ok(rules.has('private-ipv4'));
  assert.ok(rules.has('internal-domain'));
  assert.ok(rules.has('local-user-path'));
  assert.equal(findWikiLeaks('纯公开技术笔记：Pipecat 与 WebRTC 实时链路').length, 0);
});

test('buildWikiDatasetFromLocalVault builds valid dataset with resolved Aster hrefs and rejects leaks', () => {
  const root = mkdtempSync(join(tmpdir(), 'aster-wiki-sync-'));
  try {
    mkdirSync(join(root, 'vault', 'concepts'), { recursive: true });
    mkdirSync(join(root, 'vault', 'patterns'), { recursive: true });
    mkdirSync(join(root, 'data'), { recursive: true });

    writeFileSync(
      join(root, 'public-content.json'),
      JSON.stringify([
        { slug: 'voice-post', type: 'post', status: 'published', visibility: 'public', title: '实时语音拆解' },
      ]),
    );
    writeFileSync(
      join(root, 'vault', 'concepts', 'voice-agent.md'),
      `---\nid: "concept/voice-agent"\nslug: "voice-agent"\ntitle: "Voice Agent"\ndescription: "简介"\ndomain: "ai-agent"\nsource_latest_at: "2026-12-27"\nprovenance:\n  - source_id: "aster:voice-post"\n    title: "实时语音拆解"\n    date: "2026-12-20"\n    kind: "aster_post"\n---\n<!-- WIKI:AUTO:START -->\n# Voice Agent\n\n简介\n\n## 核心要点\n\n- 参考 [[pattern/bg-split|前后台拆开跑]]\n<!-- WIKI:AUTO:END -->\n<!-- WIKI:HUMAN:START -->\n<!-- 在此区块自由补充个人笔记，保留 -->\n<!-- WIKI:HUMAN:END -->\n`,
    );
    writeFileSync(
      join(root, 'vault', 'patterns', 'bg-split.md'),
      `---\nid: "pattern/bg-split"\nslug: "bg-split"\ntitle: "前后台拆开跑"\ndescription: "解耦慢操作"\ndomain: "ai-agent"\nsource_latest_at: "2026-12-27"\n---\n<!-- WIKI:AUTO:START -->\n# 前后台拆开跑\n\n解耦慢操作\n<!-- WIKI:AUTO:END -->\n`,
    );

    const dataset = buildWikiDatasetFromLocalVault(root, {
      publicContentPath: join(root, 'public-content.json'),
    });
    const validation = validateWikiDataset(dataset);
    assert.equal(validation.valid, true, validation.errors.join('; '));
    assert.equal(dataset.cards.length, 2);
    const voice = dataset.cards.find((c) => c.id === 'concept/voice-agent');
    assert.equal(voice.provenance[0].href, '/posts/voice-post');
    assert.equal(voice.hasHumanNotes, false);
    assert.deepEqual(voice.outgoingIds, ['pattern/bg-split']);
    assert.equal(dataset.edges.length, 1);

    // Injecting a sensitive leak fails validation
    const dirty = structuredClone(dataset);
    dirty.cards[0].bodyMarkdown += '\n泄漏地址 http://192.168.1.9/admin';
    assert.equal(validateWikiDataset(dirty).valid, false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
