import '@/app/styles/work-macro-visual.css';

export type WorkMacroSlug =
  | 'voice-ai-benchmark'
  | 'voice-agent-lab'
  | 'agentic-self-heal-harness'
  | 'personal-llm-wiki';

const SUPPORTED_SLUGS = new Set<string>([
  'voice-ai-benchmark',
  'voice-agent-lab',
  'agentic-self-heal-harness',
  'personal-llm-wiki',
]);

export function hasWorkMacroVisual(slug?: string): slug is WorkMacroSlug {
  return Boolean(slug && SUPPORTED_SLUGS.has(slug));
}

export function WorkMacroVisual({
  slug,
  editionCount = 5,
}: {
  slug: WorkMacroSlug;
  editionCount?: number;
}) {
  switch (slug) {
    case 'voice-ai-benchmark':
      return <BenchmarkMacroCard editionCount={editionCount} />;
    case 'voice-agent-lab':
      return <VoiceLabMacroCard />;
    case 'agentic-self-heal-harness':
      return <SelfHealMacroCard />;
    case 'personal-llm-wiki':
      return <WikiMacroCard />;
  }
}

function BenchmarkMacroCard({ editionCount }: { editionCount: number }) {
  return (
    <div
      className="work-macro-visual work-macro--benchmark"
      role="img"
      aria-label="中文 Voice AI 评测基准站速度与成本最优边界交互视图"
    >
      <div className="wm-topbar">
        <span className="wm-mono-kicker">TTFA × COST · 67 MODELS</span>
        <span className="wm-status-pill">
          <span className="wm-dot wm-dot--ok" aria-hidden="true" />
          {editionCount} 期实测
        </span>
      </div>

      <div className="wm-bench-stage">
        <svg viewBox="0 0 460 206" className="wm-bench-svg" aria-hidden="true">
          <defs>
            <radialGradient id="wm-opt-zone" cx="14%" cy="88%" r="54%">
              <stop offset="0%" stopColor="currentColor" stopOpacity="0.16" />
              <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect x="26" y="14" width="414" height="164" rx="10" className="wm-bench-zone" fill="url(#wm-opt-zone)" />
          {/* Subtle axis hairlines */}
          <g className="wm-bench-grid">
            <line x1="26" y1="54" x2="440" y2="54" />
            <line x1="26" y1="96" x2="440" y2="96" />
            <line x1="26" y1="138" x2="440" y2="138" />
            <line x1="128" y1="14" x2="128" y2="178" />
            <line x1="234" y1="14" x2="234" y2="178" />
            <line x1="340" y1="14" x2="340" y2="178" />
          </g>
          <path d="M26 14 V178 H440" className="wm-bench-axis" fill="none" />

          {/* Background cluster dots */}
          <g className="wm-bench-ghosts">
            <circle cx="152" cy="48" r="4" />
            <circle cx="186" cy="64" r="4.5" />
            <circle cx="216" cy="42" r="4" />
            <circle cx="244" cy="84" r="4.5" />
            <circle cx="282" cy="70" r="4" />
            <circle cx="316" cy="94" r="4" />
            <circle cx="364" cy="112" r="4" />
            <circle cx="176" cy="116" r="4" />
            <circle cx="268" cy="126" r="4" />
            <circle cx="394" cy="148" r="4" />
          </g>

          {/* Optimal frontier curve */}
          <path
            d="M84 86 C104 128 158 148 228 156 C294 163 346 164 388 164"
            className="wm-bench-frontier"
            fill="none"
          />

          {/* Highlighted frontier nodes */}
          <g className="wm-bench-node wm-bench-node--accent">
            <circle cx="84" cy="86" r="14" className="wm-bench-halo" />
            <circle cx="84" cy="86" r="6.5" className="wm-bench-core" />
          </g>
          <g className="wm-bench-node wm-bench-node--ink">
            <circle cx="136" cy="136" r="6" className="wm-bench-core" />
          </g>
          <g className="wm-bench-node wm-bench-node--ok">
            <circle cx="266" cy="158" r="13" className="wm-bench-halo" />
            <circle cx="266" cy="158" r="6.5" className="wm-bench-core" />
          </g>
          <g className="wm-bench-node wm-bench-node--ink">
            <circle cx="388" cy="164" r="5" className="wm-bench-core" />
          </g>
        </svg>

        {/* Crisp HTML-rendered readable model callout badges */}
        <span className="wm-chip wm-chip--accent wm-bench-tag wm-bench-tag--1">
          <strong>Gemini 4 Live</strong>
          <em>0.41s</em>
        </span>
        <span className="wm-chip wm-bench-tag wm-bench-tag--2">
          <strong>Deepslate Opal</strong>
        </span>
        <span className="wm-chip wm-chip--ok wm-bench-tag wm-bench-tag--3">
          <strong>Qwen 3.1 Flash</strong>
          <em>$0.59/h</em>
        </span>
        <span className="wm-bench-corner">↙ 更快且更省</span>
      </div>
    </div>
  );
}

function VoiceLabMacroCard() {
  const bars = [14, 24, 18, 32, 22, 36, 28, 16, 26, 34, 20, 12, 8, 6];
  return (
    <div
      className="work-macro-visual work-macro--lab"
      role="img"
      aria-label="Mina Voice Agent 前后台双循环与 38ms 抢话停播状态机卡片"
    >
      <div className="wm-topbar">
        <span className="wm-mono-kicker">DUAL-LOOP STATE MACHINE</span>
        <span className="wm-status-pill wm-status-pill--signal">⚡ 38ms 抢话停播</span>
      </div>

      <div className="wm-lab-stack">
        {/* Track 1: Foreground fast audio loop */}
        <div className="wm-lab-track wm-lab-track--fast">
          <div className="wm-lab-track__head">
            <span className="wm-lab-badge wm-lab-badge--signal">FAST LOOP</span>
            <span className="wm-lab-meta">前台实时语音环 · req_v2</span>
          </div>
          <div className="wm-lab-track__body">
            <div className="wm-wave" aria-hidden="true">
              {bars.map((h, i) => (
                <span
                  key={i}
                  className={i >= 10 ? 'wm-wave__bar wm-wave__bar--cut' : 'wm-wave__bar'}
                  style={{ height: `${h}px` }}
                />
              ))}
            </div>
            <span className="wm-lab-pill wm-lab-pill--cut">清待播队列 → 升版</span>
          </div>
        </div>

        {/* Decoupled async boundary */}
        <div className="wm-lab-bridge" aria-hidden="true">
          <span className="wm-lab-bridge__line" />
          <span className="wm-lab-bridge__tag">异步解耦 · event_time / operation_id</span>
          <span className="wm-lab-bridge__line" />
        </div>

        {/* Track 2: Background slow loop + Write-Once */}
        <div className="wm-lab-track wm-lab-track--slow">
          <div className="wm-lab-track__head">
            <span className="wm-lab-badge wm-lab-badge--ok">ASYNC WORKER</span>
            <span className="wm-lab-meta">后台工具与幂等网关</span>
          </div>
          <div className="wm-lab-steps">
            <span className="wm-step-node">会议理解</span>
            <span className="wm-step-arrow" aria-hidden="true">→</span>
            <span className="wm-step-node">任务提案</span>
            <span className="wm-step-arrow" aria-hidden="true">→</span>
            <span className="wm-step-node wm-step-node--ok">✓ Write-Once (写=1 重=0)</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function SelfHealMacroCard() {
  const runs: Array<'ok' | 'fail' | 'active'> = [
    'ok', 'ok', 'ok', 'fail', 'ok', 'ok', 'ok', 'ok',
    'ok', 'fail', 'fail', 'ok', 'ok', 'ok', 'ok', 'active',
  ];
  return (
    <div
      className="work-macro-visual work-macro--harness"
      role="img"
      aria-label="Agentic Self-Heal Harness 隔离工作树、反删断言与四层熔断终端视图"
    >
      <div className="wm-term-bar">
        <span className="wm-term-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="wm-term-branch">worktree · autofix/tkt-073227</span>
        <span className="wm-term-shield">main untouched</span>
      </div>

      <div className="wm-term-body">
        <div className="wm-term-line">
          <span className="wm-term-prompt">$</span>
          <span className="wm-term-cmd">self-heal verify --isolated</span>
        </div>
        <div className="wm-term-line wm-term-line--fail">
          <span className="wm-term-tag wm-term-tag--fail">FAIL</span>
          <span>billing_discount_test.py · fp:67af2445</span>
        </div>
        <div className="wm-term-line wm-term-line--ok">
          <span className="wm-term-tag wm-term-tag--ok">DIFF</span>
          <span>+4 -2 lines · 0 assertions removed</span>
        </div>
        <div className="wm-term-line wm-term-line--warn">
          <span className="wm-term-tag wm-term-tag--warn">GATE</span>
          <span>4-layer breaker (2/6) → pending_review</span>
        </div>
      </div>

      <div className="wm-term-foot">
        <span className="wm-term-foot__label">HEALTH TIMELINE</span>
        <div className="wm-health-bars" aria-hidden="true">
          {runs.map((state, idx) => (
            <span key={idx} className={`wm-health-bar wm-health-bar--${state}`} />
          ))}
        </div>
      </div>
    </div>
  );
}

function WikiMacroCard() {
  return (
    <div
      className="work-macro-visual work-macro--wiki"
      role="img"
      aria-label="Personal OKF LLM Wiki 离线多跳知识图谱与 6.7ms FTS5+PPR 检索视图"
    >
      <div className="wm-wiki-search">
        <span className="wm-wiki-kbd">⌘K</span>
        <span className="wm-wiki-query">Write-Once 前后台分离</span>
        <span className="wm-wiki-latency">6.7ms · FTS5+PPR</span>
      </div>

      <div className="wm-wiki-graph">
        <svg viewBox="0 0 460 190" className="wm-wiki-edges" aria-hidden="true">
          <g className="wm-wiki-edge-group">
            <path d="M230 96 Q155 56 100 44" />
            <path d="M230 96 Q310 54 364 46" />
            <path d="M230 96 Q152 134 102 148" />
            <path d="M230 96 Q312 136 364 146" />
            <path d="M100 44 Q100 96 102 148" className="wm-wiki-edge--dashed" />
            <path d="M364 46 Q364 96 364 146" className="wm-wiki-edge--dashed" />
          </g>
        </svg>

        <span className="wm-wiki-node wm-wiki-node--tl">
          <i className="wm-nd wm-nd--accent" aria-hidden="true" />
          [[前后台双循环]]
        </span>
        <span className="wm-wiki-node wm-wiki-node--tr">
          <i className="wm-nd wm-nd--ok" aria-hidden="true" />
          [[Write-Once 幂等]]
        </span>
        <span className="wm-wiki-node wm-wiki-node--hub">
          [[OKF 0.2]]
        </span>
        <span className="wm-wiki-node wm-wiki-node--bl">
          <i className="wm-nd wm-nd--signal" aria-hidden="true" />
          [[七层脱敏]]
        </span>
        <span className="wm-wiki-node wm-wiki-node--br">
          <i className="wm-nd wm-nd--accent" aria-hidden="true" />
          [[llms.txt]]
        </span>
      </div>
    </div>
  );
}
