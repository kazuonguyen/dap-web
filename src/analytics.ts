import type { DataRow } from './data';

export type Metric = 'rmse_t_ha' | 'mae_t_ha' | 'r2';
export type ResearchQuestionId =
  | 'global_driver'
  | 'anomaly_drivers'
  | 'method_agreement'
  | 'strongest_events'
  | 'heat_drought_features'
  | 'model_reliability';

export function textValue(row: DataRow, key: string): string {
  const value = row[key];
  return value === null || value === undefined ? '' : String(value);
}

export function numericValue(row: DataRow, key: string): number {
  const value = row[key];
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function boolValue(row: DataRow, key: string): boolean {
  const value = row[key];
  if (typeof value === 'boolean') {
    return value;
  }
  return String(value).toLowerCase() === 'true';
}

export function eventKey(row: DataRow): string {
  return [
    textValue(row, 'country'),
    textValue(row, 'region'),
    textValue(row, 'crop'),
    textValue(row, 'year'),
    textValue(row, 'window'),
  ].join('|');
}

export function uniqueOptions(rows: DataRow[], key: string): string[] {
  return Array.from(new Set(rows.map((row) => textValue(row, key)).filter(Boolean))).sort((a, b) =>
    a.localeCompare(b, undefined, { numeric: true }),
  );
}

export function selectBestModel(rows: DataRow[], metric: Metric): DataRow | undefined {
  if (rows.length === 0) {
    return undefined;
  }
  const direction = metric === 'r2' ? -1 : 1;
  return [...rows].sort((a, b) => direction * (numericValue(a, metric) - numericValue(b, metric)))[0];
}

export type AnomalyFilters = {
  crop?: string;
  region?: string;
  year?: string;
  window?: string;
  anomalyOnly?: boolean;
};

export function filterAnomalyRows(rows: DataRow[], filters: AnomalyFilters): DataRow[] {
  return sortByResidual(
    rows.filter((row) => {
      if (filters.crop && textValue(row, 'crop') !== filters.crop) return false;
      if (filters.region && textValue(row, 'region') !== filters.region) return false;
      if (filters.year && textValue(row, 'year') !== filters.year) return false;
      if (filters.window && textValue(row, 'window') !== filters.window) return false;
      if (filters.anomalyOnly && !boolValue(row, 'is_low_yield_anomaly')) return false;
      return true;
    }),
  );
}

export function sortByResidual(rows: DataRow[]): DataRow[] {
  return [...rows].sort((a, b) => numericValue(a, 'trend_residual_z') - numericValue(b, 'trend_residual_z'));
}

export function topBy(rows: DataRow[], key: string, limit = 5, direction: 'asc' | 'desc' = 'desc'): DataRow[] {
  const sign = direction === 'desc' ? -1 : 1;
  return [...rows].sort((a, b) => sign * (numericValue(a, key) - numericValue(b, key))).slice(0, limit);
}

export function rowsToCsv(rows: DataRow[]): string {
  if (rows.length === 0) {
    return '';
  }
  const columns = Object.keys(rows[0]);
  return [
    columns.join(','),
    ...rows.map((row) => columns.map((column) => csvCell(row[column])).join(',')),
  ].join('\n');
}

function csvCell(value: unknown): string {
  if (value === null || value === undefined) {
    return '';
  }
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export type ResearchEvidence = {
  primary?: string;
  secondary?: string;
  rows: DataRow[];
};

export function deriveResearchEvidence(
  id: ResearchQuestionId,
  tables: Record<string, DataRow[]>,
): ResearchEvidence {
  const rankings = tables['method_driver_rankings.csv'] ?? [];
  const agreement = tables['method_agreement_matrix.csv'] ?? [];
  const anomalies = tables['low_yield_anomalies.csv'] ?? [];
  const features = tables['driver_group_features.csv'] ?? [];
  const performance = tables['model_performance.csv'] ?? [];

  if (id === 'global_driver') {
    const globalRows = rankings.filter((row) => textValue(row, 'scope') === 'global' && numericValue(row, 'rank') === 1);
    const counts = countBy(globalRows, 'driver_group');
    return {
      primary: maxCountKey(counts) ?? textValue(agreement.find((row) => textValue(row, 'scope') === 'global') ?? {}, 'consensus_driver'),
      secondary: textValue(agreement.find((row) => textValue(row, 'scope') === 'global') ?? {}, 'methods_supporting'),
      rows: globalRows.slice(0, 8),
    };
  }

  if (id === 'anomaly_drivers') {
    const anomalyRows = rankings.filter((row) => textValue(row, 'scope') === 'anomaly' && numericValue(row, 'rank') === 1);
    return {
      primary: textValue(agreement.find((row) => textValue(row, 'scope') === 'anomaly') ?? {}, 'consensus_driver'),
      secondary: textValue(agreement.find((row) => textValue(row, 'scope') === 'anomaly') ?? {}, 'methods_supporting'),
      rows: anomalyRows.slice(0, 8),
    };
  }

  if (id === 'method_agreement') {
    return {
      primary: agreement.map((row) => `${textValue(row, 'scope')}: ${textValue(row, 'consensus_driver')}`).join('; '),
      secondary: agreement.map((row) => textValue(row, 'interpretation')).filter(Boolean).join(' '),
      rows: agreement,
    };
  }

  if (id === 'strongest_events') {
    const strongest = sortByResidual(anomalies).slice(0, 10);
    return {
      primary: strongest[0] ? eventKey(strongest[0]) : '',
      secondary: strongest[0] ? String(numericValue(strongest[0], 'trend_residual_z').toFixed(2)) : '',
      rows: strongest,
    };
  }

  if (id === 'heat_drought_features') {
    const rows = features.filter((row) => ['heat', 'drought'].includes(textValue(row, 'driver_group'))).slice(0, 16);
    return {
      primary: 'heat; drought',
      secondary: String(rows.length),
      rows,
    };
  }

  const residualRows = performance.filter((row) => textValue(row, 'target') === 'trend_residual_t_ha');
  const best = selectBestModel(
    residualRows.filter((row) => textValue(row, 'scope') === 'all_rows'),
    'rmse_t_ha',
  );
  return {
    primary: best ? `${numericValue(best, 'r2').toFixed(3)} R2, ${numericValue(best, 'rmse_t_ha').toFixed(3)} RMSE` : '',
    secondary: best ? textValue(best, 'protocol') : '',
    rows: residualRows,
  };
}

function countBy(rows: DataRow[], key: string): Record<string, number> {
  return rows.reduce<Record<string, number>>((acc, row) => {
    const value = textValue(row, key);
    if (value) {
      acc[value] = (acc[value] ?? 0) + 1;
    }
    return acc;
  }, {});
}

function maxCountKey(counts: Record<string, number>): string | undefined {
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0];
}
