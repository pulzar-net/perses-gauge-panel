import type { PanelPlugin } from '@perses-dev/plugin-system';

import type { PulzrGaugePanelOptions, PulzrGaugePanelProps } from './pulzr-gauge-panel-types';
import { PulzrGaugePanelComponent } from './PulzrGaugePanelComponent';
import { PulzrGaugePanelSettingsEditor } from './PulzrGaugePanelSettingsEditor';

export const PulzrGaugePanel: PanelPlugin<PulzrGaugePanelOptions, PulzrGaugePanelProps> = {
  PanelComponent: PulzrGaugePanelComponent,
  panelOptionsEditorComponents: [{ label: 'Settings', content: PulzrGaugePanelSettingsEditor }],
  supportedQueryTypes: ['TimeSeriesQuery'],
  createInitialOptions: () => ({ calculation: 'last-number' }),
};
