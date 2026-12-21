# Gauge panel for Perses

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://github.com/pulzar-net/perses-gauge-panel/releases/latest/download/preview-dark.png">
  <img alt="The PulzrGaugePanel: a chamber temperature gauge, its scale colored below, inside and above a target band" src="https://github.com/pulzar-net/perses-gauge-panel/releases/latest/download/preview-light.png">
</picture>

`PulzrGaugePanel` is a half-circle gauge, drawn with ECharts, measured against a band that can move: a target and its tolerance that follow a recipe, or a low and high from two other fields. Its one arc is colored below the band, inside it and above it (the band full, the rest faded), with a needle across it at the value and the value under it. It looks like the gauge `@pulzr/sdk/board` draws. Hovering (or tapping) a gauge shows a tooltip naming that zone, the value, the target and the range.

```yaml
kind: Panel
spec:
  display: { name: Chamber temperature }
  plugin:
    kind: PulzrGaugePanel
    spec:
      format: { unit: fahrenheit, decimalPlaces: 1 }
      min: 40
      max: 100
      legend: { show: false }
      zones:
        below: { name: Too cool, color: '#2a78d6' }
        inside: { name: In range, color: '#2e9d5b' }
        above: { name: Too warm, color: '#d64545' }
  queries:
    - kind: TimeSeriesQuery
      spec:
        plugin:
          kind: PulzrFieldQuery
          spec:
            field: cham.t
            band: { center: sp.t, spread: sp.t_tol }
```

- Each series of the queries is one gauge, its value by `calculation` (any Perses calculation, `last-number` unless set), formatted by `format`. Several series sit side by side.
- The band is the two series labeled `band=lo` and `band=hi`, by the same calculation. The [Pulzr Net datasource](https://github.com/pulzar-net/perses-pulzr-datasource) labels a field query's `band` this way, whether `{center, spread}` (a target ± a tolerance), `{lo, hi}` (two fields) or fixed numbers. Any datasource can do the same.
- The target in the tooltip is the band's middle: a `{center, spread}` band's center.
- `zones.below`, `zones.inside` and `zones.above` name and color the three parts of the scale. Unnamed, they are `Below range`, `In range` and `Above range`; uncolored, the theme's info, success and warning colors. A value on an edge is in range.
- `markers` lists queries, by index, whose series are drawn as a small arrow just outside every gauge's scale instead of as gauges of their own, and named in the tooltip: an outside reading against the chamber's, say (`markers: [1]` with the outside field as the second query).
- `min` and `max` are the scale's ends, 0 and 100 unless set (`max` is 1 for `percent-decimal`). A value or band past them is drawn at the end.
- Without a band, the gauge is the band's color throughout and the tooltip shows the value only.
- `legend.show: false` leaves out the series' name under the gauge.

## Install

Put the archive (`PulzrGaugePanel-<version>.tar.gz`, from the releases) in a folder listed in the Perses server's `plugin.archive_paths`. To embed it, install the npm tarball from the same release: `npm install https://github.com/pulzar-net/perses-gauge-panel/releases/download/v0.3.1/pulzr-perses-gauge-panel-0.3.1.tgz`.

## Development

```bash
npm install
npm test
percli plugin test-schemas
npm run build
percli plugin build
```

### Releasing

Set the new version in `package.json` and commit. Write the release notes
in `notes.md`, then tag with them as the tag's message and push it:

```bash
git tag -a v0.2.0 --cleanup=whitespace -F notes.md && git push origin v0.2.0
```

The tag's message is the GitHub release's notes; with none, the workflow
falls back to GitHub's generated notes, and fails if those are empty too.

The Release workflow tests and builds, and attaches the Perses plugin archive and the npm tarball to a GitHub release. It publishes to npm too, but a failed npm publish does not stop the release.

## License

Apache 2.0.
