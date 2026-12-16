import type { FormatOptions } from '@perses-dev/components';
import type { CalculationType, PanelProps } from '@perses-dev/plugin-system';
import type { TimeSeriesData } from '@perses-dev/spec';

/** Where a value sits against its band. */
export type ZoneKey = 'below' | 'inside' | 'above';

export interface GaugeZone {
  /** What the zone is called in the tooltip: `Too cold`. */
  name?: string;
  /** Any CSS color. */
  color?: string;
}

export interface PulzrGaugePanelOptions {
  /** How each series becomes one value. `last-number` unless set. */
  calculation?: CalculationType;
  format?: FormatOptions;
  /** The scale's start. 0 unless set. */
  min?: number;
  /** The scale's end. 100 unless set (1 for `percent-decimal`). */
  max?: number;
  /** The series' name under each gauge. Shown unless `show: false`, as the stock GaugeChart's legend. */
  legend?: { show?: boolean };
  /** Queries, by index, drawn as a small arrow outside every gauge's scale (an outside reading against the chamber's) rather than as gauges. */
  markers?: number[];
  /** The names and colors of the scale below the band, the band itself and above it. */
  zones?: Partial<Record<ZoneKey, GaugeZone>>;
}

export type PulzrGaugePanelProps = PanelProps<PulzrGaugePanelOptions, TimeSeriesData>;
