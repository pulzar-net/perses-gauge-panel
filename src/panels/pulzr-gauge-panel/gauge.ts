import type { CalculationType } from '@perses-dev/plugin-system';
import { CalculationsMap } from '@perses-dev/plugin-system';
import type { TimeSeriesData } from '@perses-dev/spec';

import type { ZoneKey } from './pulzr-gauge-panel-types';

/** The label, and its two values, that mark a series as a band edge (the Pulzr datasource's `band: {...}`). */
export const BAND_LABEL = 'band';

export interface Band {
  lo: number;
  hi: number;
}

export interface GaugeValue {
  name: string;
  value: number | undefined;
}

export interface GaugeData {
  values: GaugeValue[];
  /** The `markers` queries' series: drawn as an arrow on every gauge, not as gauges of their own. */
  markers: GaugeValue[];
  /** The band, from the series labeled `band=lo` and `band=hi`, when both have a value. */
  band?: Band;
}

const num = (v: number | null | undefined): number | undefined =>
  typeof v === 'number' && Number.isFinite(v) ? v : undefined;

/**
 * Each series as one value by `calculation` (`last-number` unless set): a gauge for each series not labeled `band`, and the band from the two
 * that are (lo and hi, in either order). The series of the queries indexed in `markers` are markers instead of gauges.
 */
export function gaugeData(
  results: Array<{ data: TimeSeriesData }>,
  calculation?: CalculationType,
  markers: number[] = [],
): GaugeData {
  const calculate = CalculationsMap[calculation ?? 'last-number'] ?? CalculationsMap['last-number'];
  const values: GaugeValue[] = [];
  const marks: GaugeValue[] = [];
  const edges: Partial<Record<'lo' | 'hi', number>> = {};
  for (const [i, result] of results.entries()) {
    for (const series of result.data.series) {
      const value = num(calculate(series.values));
      const edge = series.labels?.[BAND_LABEL];
      if (edge === 'lo' || edge === 'hi') {
        if (value !== undefined) edges[edge] = value;
      } else if (markers.includes(i)) {
        if (value !== undefined) marks.push({ name: series.formattedName ?? series.name, value });
      } else {
        values.push({ name: series.formattedName ?? series.name, value });
      }
    }
  }
  const { lo, hi } = edges;
  return {
    values,
    markers: marks,
    band: lo === undefined || hi === undefined ? undefined : { lo: Math.min(lo, hi), hi: Math.max(lo, hi) },
  };
}

/** Where a value sits against the band; its edges are inside. */
export function zoneOf(value: number | undefined, band: Band | undefined): ZoneKey | undefined {
  if (value === undefined || !band) return undefined;
  if (value < band.lo) return 'below';
  if (value > band.hi) return 'above';
  return 'inside';
}

/** The band's middle: a `center ± spread` band's center. */
export const targetOf = (band: Band): number => (band.lo + band.hi) / 2;

/** How far along the scale a value is, 0 to 1. */
export function fractionOf(value: number, min: number, max: number): number {
  if (max <= min) return 0;
  return Math.min(1, Math.max(0, (value - min) / (max - min)));
}

/**
 * The scale's colors as ECharts gauge axisLine stops, `[[upTo, color], ...]` with upTo from 0 to 1: below the band,
 * the band, above it. Without a band the scale is the band's color throughout.
 */
export function axisStops(
  band: Band | undefined,
  min: number,
  max: number,
  colors: Record<ZoneKey, string>,
): Array<[number, string]> {
  if (!band) return [[1, colors.inside]];
  const stops: Array<[number, string]> = [
    [fractionOf(band.lo, min, max), colors.below],
    [fractionOf(band.hi, min, max), colors.inside],
    [1, colors.above],
  ];
  // A zone pushed off the scale has no width: ECharts would draw nothing for it anyway, but keep the stops rising.
  return stops.filter(([upTo], i) => i === stops.length - 1 || upTo > 0);
}
