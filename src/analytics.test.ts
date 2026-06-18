import { describe, expect, it } from 'vitest';
import { deriveResearchEvidence, eventKey, filterAnomalyRows, selectBestModel } from './analytics';
import type { DataRow } from './data';

describe('analytics', () => {
  it('selects lower error metrics and higher R2 correctly', () => {
    const rows: DataRow[] = [
      { model: 'a', rmse_t_ha: 2, mae_t_ha: 3, r2: 0.9 },
      { model: 'b', rmse_t_ha: 1, mae_t_ha: 4, r2: 0.2 },
    ];
    expect(selectBestModel(rows, 'rmse_t_ha')?.model).toBe('b');
    expect(selectBestModel(rows, 'mae_t_ha')?.model).toBe('a');
    expect(selectBestModel(rows, 'r2')?.model).toBe('a');
  });

  it('builds stable event keys', () => {
    expect(
      eventKey({ country: 'United States', region: 'Kansas', crop: 'Oats', year: 2012, window: 'spring' }),
    ).toBe('United States|Kansas|Oats|2012|spring');
  });

  it('filters anomaly rows and sorts strongest negative residual first', () => {
    const rows: DataRow[] = [
      { crop: 'Oats', region: 'Kansas', year: 2012, window: 'spring', trend_residual_z: -1.2, is_low_yield_anomaly: true },
      { crop: 'Oats', region: 'Kansas', year: 2013, window: 'spring', trend_residual_z: -2.3, is_low_yield_anomaly: true },
      { crop: 'Wheat', region: 'Kansas', year: 2012, window: 'spring', trend_residual_z: 0.1, is_low_yield_anomaly: false },
    ];
    const filtered = filterAnomalyRows(rows, { crop: 'Oats', anomalyOnly: true });
    expect(filtered.map((row) => row.year)).toEqual([2013, 2012]);
  });

  it('derives research evidence from tables', () => {
    const evidence = deriveResearchEvidence('strongest_events', {
      'low_yield_anomalies.csv': [
        { country: 'US', region: 'A', crop: 'Wheat', year: 2020, window: 'spring', trend_residual_z: -1.1 },
        { country: 'US', region: 'B', crop: 'Oats', year: 2021, window: 'spring', trend_residual_z: -2.7 },
      ],
    });
    expect(evidence.primary).toBe('US|B|Oats|2021|spring');
    expect(evidence.rows).toHaveLength(2);
  });
});
