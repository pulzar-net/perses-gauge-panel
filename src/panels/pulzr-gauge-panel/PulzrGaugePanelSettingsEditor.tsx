import { FormControlLabel, Switch, TextField } from '@mui/material';
import { FormatControls, OptionsEditorColumn, OptionsEditorGrid, OptionsEditorGroup } from '@perses-dev/components';
import type { OptionsEditorProps } from '@perses-dev/plugin-system';
import { CalculationSelector } from '@perses-dev/plugin-system';
import type { ReactElement } from 'react';

import type { GaugeZone, PulzrGaugePanelOptions, ZoneKey } from './pulzr-gauge-panel-types';

const text = (v: string): string | undefined => (v.trim() ? v : undefined);
const number = (v: string): number | undefined => (v.trim() === '' || Number.isNaN(Number(v)) ? undefined : Number(v));

const ZONES: Array<[ZoneKey, string]> = [
  ['below', 'Below the band'],
  ['inside', 'In the band'],
  ['above', 'Above the band'],
];

export function PulzrGaugePanelSettingsEditor({
  value,
  onChange,
}: OptionsEditorProps<PulzrGaugePanelOptions>): ReactElement {
  const setZone = (key: ZoneKey, zone: GaugeZone): void =>
    onChange({ ...value, zones: { ...value.zones, [key]: zone.name || zone.color ? zone : undefined } });
  return (
    <OptionsEditorGrid>
      <OptionsEditorColumn>
        <OptionsEditorGroup title="Value">
          <CalculationSelector
            value={value.calculation ?? 'last-number'}
            onChange={(calculation) => onChange({ ...value, calculation })}
          />
          <TextField
            size="small"
            type="number"
            label="Min"
            value={value.min ?? ''}
            onChange={(e) => onChange({ ...value, min: number(e.target.value) })}
          />
          <TextField
            size="small"
            type="number"
            label="Max"
            value={value.max ?? ''}
            onChange={(e) => onChange({ ...value, max: number(e.target.value) })}
          />
          <FormControlLabel
            control={
              <Switch
                checked={value.legend?.show ?? true}
                onChange={(e) => onChange({ ...value, legend: e.target.checked ? undefined : { show: false } })}
              />
            }
            label="Series name under the gauge"
          />
        </OptionsEditorGroup>
        <OptionsEditorGroup title="Format">
          <FormatControls
            value={value.format ?? { unit: 'decimal' }}
            onChange={(format) => onChange({ ...value, format })}
          />
        </OptionsEditorGroup>
      </OptionsEditorColumn>
      <OptionsEditorColumn>
        {ZONES.map(([key, title]) => (
          <OptionsEditorGroup key={key} title={title}>
            <TextField
              size="small"
              label="Name"
              value={value.zones?.[key]?.name ?? ''}
              onChange={(e) => setZone(key, { ...value.zones?.[key], name: text(e.target.value) })}
            />
            <TextField
              size="small"
              label="Color"
              helperText="Any CSS color. Empty: the theme's."
              value={value.zones?.[key]?.color ?? ''}
              onChange={(e) => setZone(key, { ...value.zones?.[key], color: text(e.target.value) })}
            />
          </OptionsEditorGroup>
        ))}
      </OptionsEditorColumn>
    </OptionsEditorGrid>
  );
}
