import type { HiddenState, ValueAnchor } from '../types.js';
import { VALUE_ANCHORS } from './config.js';

const BAR_CHARS = 10;

const INTENSITY_BARS: readonly string[] = [
  '░░░░░░░░░░',
  '█░░░░░░░░░',
  '██░░░░░░░░',
  '███░░░░░░░',
  '████░░░░░░',
  '█████░░░░░',
  '██████░░░░',
  '███████░░░',
  '████████░░',
  '█████████░',
  '██████████',
];

const DEGREE_LABELS: { max: number; label: string }[] = [
  { max: 20, label: '几近消散' },
  { max: 40, label: '微弱回响' },
  { max: 60, label: '此消彼长' },
  { max: 80, label: '正在成型' },
  { max: 100, label: '根深蒂固' },
];

export interface TendencyBarEntry {
  name: ValueAnchor;
  bar: string;
  degreeLabel: string;
  value: number;
}

export function valueToBar(value: number): string {
  const clamped = Math.max(0, Math.min(100, value));
  const index = Math.min(BAR_CHARS, Math.floor(clamped / 10));
  return INTENSITY_BARS[index] ?? INTENSITY_BARS[0];
}

export function valueToDegreeLabel(value: number): string {
  const clamped = Math.max(0, Math.min(100, value));
  for (const { max, label } of DEGREE_LABELS) {
    if (clamped <= max) return label;
  }
  return DEGREE_LABELS[DEGREE_LABELS.length - 1].label;
}

export function buildTendencyBars(state: HiddenState): TendencyBarEntry[] {
  return VALUE_ANCHORS.map((name) => ({
    name,
    value: state[name],
    bar: valueToBar(state[name]),
    degreeLabel: valueToDegreeLabel(state[name]),
  }));
}
