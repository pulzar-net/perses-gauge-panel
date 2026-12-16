import type { TimeSeriesData } from '@perses-dev/spec';

import { axisStops, gaugeData, targetOf, zoneOf } from './gauge';

const data = (
  ...series: Array<{ name: string; values: Array<number | null>; band?: 'lo' | 'hi' }>
): TimeSeriesData => ({
  series: series.map(({ name, values, band }) => ({
    name,
    labels: band ? { band } : undefined,
    values: values.map((v, i): [number, number | null] => [i * 1000, v]),
  })),
});

describe('gaugeData', () => {
  it('splits the value from its band, the band by its labels and in either order', () => {
    const got = gaugeData([
      { data: data({ name: 'Chamber', values: [70, 68.4, null] }, { name: 'band lo', values: [69.8], band: 'lo' }) },
      { data: data({ name: 'band hi', values: [66.2], band: 'hi' }) },
    ]);
    expect(got.values).toEqual([{ name: 'Chamber', value: 68.4 }]);
    expect(got.band).toEqual({ lo: 66.2, hi: 69.8 });
  });

  it('takes the markers queries as markers, not gauges', () => {
    const got = gaugeData(
      [
        {
          data: data(
            { name: 'Chamber', values: [69.8] },
            { name: 'lo', values: [64], band: 'lo' },
            { name: 'hi', values: [75], band: 'hi' },
          ),
        },
        { data: data({ name: 'Outside', values: [42.1] }) },
      ],
      undefined,
      [1],
    );
    expect(got.values).toEqual([{ name: 'Chamber', value: 69.8 }]);
    expect(got.markers).toEqual([{ name: 'Outside', value: 42.1 }]);
    expect(got.band).toEqual({ lo: 64, hi: 75 });
  });

  it('has no band with only one edge, and takes the calculation', () => {
    const got = gaugeData(
      [{ data: data({ name: 'v', values: [1, 3] }, { name: 'lo', values: [1], band: 'lo' }) }],
      'mean',
    );
    expect(got.values).toEqual([{ name: 'v', value: 2 }]);
    expect(got.band).toBeUndefined();
  });
});

describe('zoneOf', () => {
  const band = { lo: 66, hi: 70 };
  it('places the value, the edges inside', () => {
    expect(zoneOf(65.9, band)).toBe('below');
    expect(zoneOf(66, band)).toBe('inside');
    expect(zoneOf(70, band)).toBe('inside');
    expect(zoneOf(70.1, band)).toBe('above');
    expect(zoneOf(68, undefined)).toBeUndefined();
    expect(targetOf(band)).toBe(68);
  });
});

describe('axisStops', () => {
  const colors = { below: 'blue', inside: 'green', above: 'red' };
  it('colors the scale by the band', () => {
    expect(axisStops({ lo: 25, hi: 75 }, 0, 100, colors)).toEqual([
      [0.25, 'blue'],
      [0.75, 'green'],
      [1, 'red'],
    ]);
  });
  it('drops a zone the scale does not reach, and is one color without a band', () => {
    expect(axisStops({ lo: -10, hi: 50 }, 0, 100, colors)).toEqual([
      [0.5, 'green'],
      [1, 'red'],
    ]);
    expect(axisStops(undefined, 0, 100, colors)).toEqual([[1, 'green']]);
  });
});
