import { describeChordAccessibility } from '@/lib/guitar-chords';
import type { ChordDefinition } from '@/lib/guitar-types';

const SVG_WIDTH = 132;
const SVG_HEIGHT = 152;
const GRID_LEFT = 24;
const GRID_TOP = 30;
const STRING_GAP = 18;
const FRET_GAP = 22;
const FRET_COUNT = 5;
const STRING_COUNT = 6;

const STRING_STROKE_WIDTHS = [1.8, 1.55, 1.35, 1.15, 1.0, 0.85] as const;

export function GuitarChordDiagram({
  chord,
  chordName,
  size = 'md',
  className = '',
  showTip = false,
  badge,
}: {
  chord?: ChordDefinition;
  chordName: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
  showTip?: boolean;
  badge?: string;
}) {
  if (!chord) {
    return (
      <div className={`guitar-chord-missing guitar-chord-missing--${size} ${className}`.trim()}>
        <strong>{chordName}</strong>
        <span>自定义和弦</span>
        <small>暂未内置指法图</small>
      </div>
    );
  }

  const baseFret = chord.baseFret ?? 1;
  const gridWidth = (STRING_COUNT - 1) * STRING_GAP;
  const gridHeight = FRET_COUNT * FRET_GAP;
  const barres = chord.barres ?? [];

  const isCoveredByBarre = (stringIndex: number, fret: number): boolean => {
    const stringNumber = 6 - stringIndex;
    return barres.some((barre) => {
      const low = Math.min(barre.fromString, barre.toString);
      const high = Math.max(barre.fromString, barre.toString);
      return barre.fret === fret && stringNumber >= low && stringNumber <= high;
    });
  };

  return (
    <figure className={`guitar-diagram guitar-diagram--${size} ${className}`.trim()}>
      <figcaption className="guitar-diagram__head">
        <span className="guitar-diagram__name">{chord.name}</span>
        {badge ? <span className="guitar-diagram__badge">{badge}</span> : null}
      </figcaption>

      <svg
        className="guitar-diagram__svg"
        viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
        role="img"
        aria-label={describeChordAccessibility(chord)}
      >
        {/* Top open / mute markers */}
        {chord.frets.map((fret, stringIndex) => {
          const x = GRID_LEFT + stringIndex * STRING_GAP;
          const y = GRID_TOP - 13;
          if (fret === -1) {
            return (
              <g key={`mute-${stringIndex}`} stroke="var(--guitar-muted, var(--journal-muted))" strokeWidth="1.6" strokeLinecap="round">
                <line x1={x - 3.6} y1={y - 3.6} x2={x + 3.6} y2={y + 3.6} />
                <line x1={x + 3.6} y1={y - 3.6} x2={x - 3.6} y2={y + 3.6} />
              </g>
            );
          }
          if (fret === 0) {
            return (
              <circle
                key={`open-${stringIndex}`}
                cx={x}
                cy={y}
                r={4.2}
                fill="none"
                stroke="var(--guitar-ink, var(--journal-ink))"
                strokeWidth="1.5"
                opacity="0.82"
              />
            );
          }
          return null;
        })}

        {/* Fret position label when higher than 1st fret */}
        {baseFret > 1 ? (
          <text
            x={GRID_LEFT - 8}
            y={GRID_TOP + FRET_GAP * 0.62}
            textAnchor="end"
            fontSize="10.5"
            fontFamily="var(--journal-mono)"
            fill="var(--guitar-muted, var(--journal-muted))"
          >
            {baseFret}品
          </text>
        ) : null}

        {/* Nut or top fret line */}
        {baseFret === 1 ? (
          <rect
            x={GRID_LEFT - 1}
            y={GRID_TOP - 2.6}
            width={gridWidth + 2}
            height={4.4}
            rx={1.5}
            fill="var(--guitar-ink, var(--journal-ink))"
          />
        ) : (
          <line
            x1={GRID_LEFT}
            y1={GRID_TOP}
            x2={GRID_LEFT + gridWidth}
            y2={GRID_TOP}
            stroke="var(--guitar-rule, var(--journal-line))"
            strokeWidth="1.5"
          />
        )}

        {/* Horizontal fret wires */}
        {Array.from({ length: FRET_COUNT }, (_, idx) => {
          const y = GRID_TOP + (idx + 1) * FRET_GAP;
          return (
            <line
              key={`fret-${idx}`}
              x1={GRID_LEFT}
              y1={y}
              x2={GRID_LEFT + gridWidth}
              y2={y}
              stroke="var(--guitar-fret-line, var(--journal-line))"
              strokeWidth="1.15"
            />
          );
        })}

        {/* Vertical guitar strings (6 -> 1) */}
        {Array.from({ length: STRING_COUNT }, (_, stringIndex) => {
          const x = GRID_LEFT + stringIndex * STRING_GAP;
          return (
            <line
              key={`string-${stringIndex}`}
              x1={x}
              y1={GRID_TOP}
              x2={x}
              y2={GRID_TOP + gridHeight}
              stroke="var(--guitar-string-line, var(--journal-muted))"
              strokeWidth={STRING_STROKE_WIDTHS[stringIndex]}
              opacity="0.72"
            />
          );
        })}

        {/* Barre capsules */}
        {barres.map((barre) => {
          const relFret = barre.fret - baseFret + 1;
          if (relFret < 1 || relFret > FRET_COUNT) return null;
          const idxA = 6 - barre.fromString;
          const idxB = 6 - barre.toString;
          const startX = GRID_LEFT + Math.min(idxA, idxB) * STRING_GAP;
          const endX = GRID_LEFT + Math.max(idxA, idxB) * STRING_GAP;
          const y = GRID_TOP + (relFret - 0.5) * FRET_GAP;
          return (
            <g key={`barre-${barre.fret}-${barre.fromString}-${barre.toString}`}>
              <rect
                x={startX - 8.2}
                y={y - 8.2}
                width={endX - startX + 16.4}
                height={16.4}
                rx={8.2}
                fill="var(--guitar-dot-fill, var(--journal-ink))"
              />
              <text
                x={(startX + endX) / 2}
                y={y + 3.8}
                textAnchor="middle"
                fontSize="10.6"
                fontWeight="700"
                fontFamily="var(--journal-editorial)"
                fill="var(--guitar-dot-ink, var(--journal-bg))"
              >
                {barre.finger}
              </text>
            </g>
          );
        })}

        {/* Pressed string dots + finger numbers */}
        {chord.frets.map((fret, stringIndex) => {
          if (fret <= 0 || isCoveredByBarre(stringIndex, fret)) return null;
          const relFret = fret - baseFret + 1;
          if (relFret < 1 || relFret > FRET_COUNT) return null;
          const x = GRID_LEFT + stringIndex * STRING_GAP;
          const y = GRID_TOP + (relFret - 0.5) * FRET_GAP;
          const finger = chord.fingers[stringIndex] ?? 0;
          return (
            <g key={`dot-${stringIndex}`}>
              <circle cx={x} cy={y} r={8.2} fill="var(--guitar-dot-fill, var(--journal-ink))" />
              {finger > 0 ? (
                <text
                  x={x}
                  y={y + 3.8}
                  textAnchor="middle"
                  fontSize="10.6"
                  fontWeight="700"
                  fontFamily="var(--journal-editorial)"
                  fill="var(--guitar-dot-ink, var(--journal-bg))"
                >
                  {finger}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>

      {showTip && chord.tip ? <p className="guitar-diagram__tip">{chord.tip}</p> : null}
    </figure>
  );
}
