import { Box, Stack, Tooltip, Typography, useTheme } from '@mui/material';
import type { FormatOptions } from '@perses-dev/components';
import { EChart, formatValue, useChartsTheme } from '@perses-dev/components';
import { GaugeChart } from 'echarts/charts';
import { color as ecColor, use as registerECharts } from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';
import type { ReactElement } from 'react';

import type { Band, GaugeValue } from './gauge';
import { axisStops, gaugeData, targetOf, zoneOf } from './gauge';
import type { PulzrGaugePanelProps, ZoneKey } from './pulzr-gauge-panel-types';

registerECharts([GaugeChart, CanvasRenderer]);

const GAUGE_MIN_WIDTH = 90;
const PANEL_PADDING_OFFSET = 20;

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
const ringWidthOf = (w: number, h: number): number => clamp(Math.round(Math.min(w, h) * 0.07), 6, 28);

/** The scale's stops with the band at full color and the rest faded, so the band stands out on the one arc. */
const fadedStops = (stops: Array<[number, string]>, inside: string): Array<[number, string]> =>
  stops.map(([upTo, c]) => [upTo, c === inside ? c : (ecColor.modifyAlpha(c, 0.45) ?? c)]);
const titleFontSizeOf = (w: number, h: number): number => clamp(Math.round(Math.min(w, h) * 0.06), 10, 16);
const valueFontSizeOf = (text: string, w: number, h: number): string =>
  `clamp(8px, ${Math.min(w, h) / Math.max(text.length, 6)}px, 64px)`;

const DEFAULT_NAMES: Record<ZoneKey, string> = { below: 'Below range', inside: 'In range', above: 'Above range' };

const numbers = { fontFeatureSettings: "'tnum' 1", fontVariantNumeric: 'tabular-nums' } as const;

interface GaugeProps {
  name: string;
  value: number | undefined;
  band?: Band;
  markers: GaugeValue[];
  markerColor: string;
  ink: string;
  min: number;
  max: number;
  format?: FormatOptions;
  colors: Record<ZoneKey, string>;
  names: Record<ZoneKey, string>;
  showName: boolean;
  width: number;
  height: number;
}

/** What the value is, where it sits against the band, the target and the range. */
function GaugeTooltip({ name, value, band, markers, format, colors, names }: GaugeProps): ReactElement {
  const zone = zoneOf(value, band);
  const rows: Array<[string, string]> = [[name || 'Value', value === undefined ? '—' : formatValue(value, format)]];
  if (band) {
    rows.push(['Target', formatValue(targetOf(band), format)]);
    rows.push(['Range', `${formatValue(band.lo, format)} – ${formatValue(band.hi, format)}`]);
  }
  for (const m of markers) if (m.value !== undefined) rows.push([m.name || 'Marker', formatValue(m.value, format)]);
  return (
    <Stack spacing={0.5} sx={{ py: 0.25, minWidth: 160 }}>
      {zone && (
        <Stack direction="row" alignItems="center" spacing={0.75}>
          <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: colors[zone], flexShrink: 0 }} />
          <Typography sx={{ fontSize: 12, fontWeight: 600, color: 'inherit' }}>{names[zone]}</Typography>
        </Stack>
      )}
      {rows.map(([label, text]) => (
        <Stack key={label} direction="row" justifyContent="space-between" spacing={2}>
          <Typography sx={{ fontSize: 12, color: 'inherit', opacity: 0.75 }}>{label}</Typography>
          <Typography sx={{ ...numbers, fontSize: 12, color: 'inherit' }}>{text}</Typography>
        </Stack>
      ))}
    </Stack>
  );
}

/**
 * One gauge: one arc in the zones' colors (the band full, below and above it faded) with a needle across it at the
 * value, and a small arrow outside it at each marker. The SDK's board renderer draws the same.
 */
function Gauge(props: GaugeProps): ReactElement {
  const { name, value, band, markers, markerColor, ink, min, max, format, colors, showName, width, height } = props;
  const chartsTheme = useChartsTheme();
  const tooltipStyle = chartsTheme.echartsTheme.tooltip as
    | { backgroundColor?: string; textStyle?: { color?: string } }
    | undefined;

  const ringWidth = ringWidthOf(width, height);
  const text = value === undefined ? '—' : formatValue(value, format);
  const base = {
    type: 'gauge',
    center: ['50%', '62%'],
    startAngle: 180,
    endAngle: 0,
    min,
    max,
    axisTick: { show: false },
    splitLine: { show: false },
    axisLabel: { show: false },
  };
  const option =
    value === undefined
      ? chartsTheme.noDataOption
      : {
          // Perses's chart replaces its option whole on every new answer:
          // animated, each refresh swept every needle up from nothing again.
          animation: false,
          series: [
            {
              // One arc, as the SDK's board draws it: the band in its color, below and above it faded, and a needle
              // across the arc at the value.
              ...base,
              radius: '90%',
              silent: true,
              progress: { show: false },
              axisLine: {
                lineStyle: { width: ringWidth, color: fadedStops(axisStops(band, min, max, colors), colors.inside) },
              },
              pointer: {
                show: true,
                icon: 'rect',
                length: '36%',
                width: Math.max(3, Math.round(ringWidth * 0.3)),
                offsetCenter: [0, '-68%'],
                itemStyle: { color: ink },
              },
              anchor: { show: false },
              detail: {
                show: true,
                width: '60%',
                borderRadius: 8,
                offsetCenter: [0, '24%'],
                color: 'inherit',
                fontSize: valueFontSizeOf(text, width, height),
                formatter: (): string => text,
              },
              data: [
                {
                  value: clamp(value, min, max),
                  name: showName ? name : '',
                  title: {
                    show: true,
                    color: chartsTheme.echartsTheme.textStyle?.color ?? 'inherit',
                    offsetCenter: [0, '55%'],
                    overflow: 'truncate',
                    fontSize: titleFontSizeOf(width, height),
                    width: width * 0.8,
                  },
                },
              ],
            },
            ...(markers.length
              ? [
                  {
                    // An arrow just outside the scale, pointing in at each marker's reading.
                    ...base,
                    radius: '90%',
                    silent: true,
                    axisLine: { show: false },
                    progress: { show: false },
                    anchor: { show: false },
                    title: { show: false },
                    detail: { show: false },
                    pointer: {
                      show: true,
                      icon: 'path://M0.7,0.7H24.8L12.8,40.8z',
                      length: '13%',
                      width: Math.max(6, Math.round(ringWidth * 0.8)),
                      offsetCenter: [0, '-104%'],
                      itemStyle: { color: markerColor },
                    },
                    data: markers
                      .filter((m) => m.value !== undefined)
                      .map((m) => ({ value: clamp(m.value!, min, max) })),
                  },
                ]
              : []),
          ],
        };

  return (
    <Tooltip
      followCursor
      enterTouchDelay={0}
      leaveTouchDelay={4000}
      title={value === undefined ? '' : <GaugeTooltip {...props} />}
      slotProps={{
        tooltip: {
          sx: {
            bgcolor: tooltipStyle?.backgroundColor,
            color: tooltipStyle?.textStyle?.color,
            px: 1.25,
            py: 0.75,
          },
        },
      }}
    >
      <Box sx={{ width, height }}>
        <EChart
          style={{ width, height }}
          sx={{ padding: `${chartsTheme.container.padding.default}px` }}
          option={option}
          theme={chartsTheme.echartsTheme}
        />
      </Box>
    </Tooltip>
  );
}

export function PulzrGaugePanelComponent({
  spec,
  queryResults,
  contentDimensions,
}: PulzrGaugePanelProps): ReactElement | null {
  const theme = useTheme();
  const chartsTheme = useChartsTheme();
  if (!contentDimensions) return null;

  const { values, markers, band } = gaugeData(queryResults, spec.calculation, spec.markers);
  const min = spec.min ?? 0;
  const max = spec.max ?? (spec.format?.unit === 'percent-decimal' ? 1 : 100);
  const colors: Record<ZoneKey, string> = {
    below: spec.zones?.below?.color ?? theme.palette.info.main,
    inside: spec.zones?.inside?.color ?? chartsTheme.thresholds.defaultColor,
    above: spec.zones?.above?.color ?? theme.palette.warning.main,
  };
  const names: Record<ZoneKey, string> = {
    below: spec.zones?.below?.name ?? DEFAULT_NAMES.below,
    inside: spec.zones?.inside?.name ?? DEFAULT_NAMES.inside,
    above: spec.zones?.above?.name ?? DEFAULT_NAMES.above,
  };
  const shown = values.length ? values : [{ name: '', value: undefined }];
  const several = shown.length > 1;
  let width = several ? contentDimensions.width / shown.length - PANEL_PADDING_OFFSET : contentDimensions.width;
  if (several && width < GAUGE_MIN_WIDTH) width = GAUGE_MIN_WIDTH;

  return (
    <Stack
      direction="row"
      spacing={several ? 2 : 0}
      justifyContent={several ? 'left' : 'center'}
      alignItems="center"
      sx={{ overflowX: several ? 'scroll' : 'auto' }}
    >
      {shown.map((series, i) => (
        <Gauge
          key={series.name || i}
          name={series.name}
          value={series.value}
          band={band}
          markers={markers}
          markerColor={theme.palette.text.secondary}
          ink={theme.palette.text.primary}
          min={min}
          max={max}
          format={spec.format}
          colors={colors}
          names={names}
          showName={spec.legend?.show ?? true}
          width={width}
          height={contentDimensions.height}
        />
      ))}
    </Stack>
  );
}
