import Papa from 'papaparse';

export type CellValue = string | number | boolean | null;
export type DataRow = Record<string, CellValue>;

export type DataBundle = {
  tables: Record<string, DataRow[]>;
  missing: string[];
  summaryMarkdown: string;
};

export const csvFiles = [
  'model_performance.csv',
  'dataset_summary.csv',
  'anomaly_scores_all_rows.csv',
  'low_yield_anomalies.csv',
  'xai_methods.csv',
  'method_settings.csv',
  'method_driver_rankings.csv',
  'method_agreement_matrix.csv',
  'shap_feature_ranking.csv',
  'shap_local_anomaly_values.csv',
  'grouped_shap_summary.csv',
  'group_permutation_importance.csv',
  'group_ablation_importance.csv',
  'ale_curves.csv',
  'lime_event_explanations.csv',
  'representative_event_explanations.csv',
  'event_method_top_drivers.csv',
  'driver_group_features.csv',
] as const;

export const assetPaths = {
  figureWorkflow: '/figures/xai/fig01_method_workflow.png',
  figureTimeline: '/figures/xai/fig02_anomaly_timeline.png',
  figureShap: '/figures/xai/fig03_shap_summary.png',
  figureGroupedShap: '/figures/xai/fig04_grouped_shap.png',
  figureGroupImportance: '/figures/xai/fig05_group_importance.png',
  figureAle: '/figures/xai/fig07_ale_curves.png',
  figureAgreement: '/figures/xai/fig08_method_agreement.png',
  paper: '/paper/final/DAP_multi_final.pdf',
};

async function loadCsv(file: string): Promise<{ file: string; rows: DataRow[]; missing?: string }> {
  const path = `/data/xai/${file}`;
  try {
    const response = await fetch(path);
    if (!response.ok) {
      return { file, rows: [], missing: path };
    }
    const text = await response.text();
    const parsed = Papa.parse<DataRow>(text, {
      header: true,
      skipEmptyLines: true,
      dynamicTyping: true,
    });
    return {
      file,
      rows: parsed.data.filter((row) => Object.keys(row).length > 0),
    };
  } catch {
    return { file, rows: [], missing: path };
  }
}

async function loadText(path: string): Promise<{ text: string; missing?: string }> {
  try {
    const response = await fetch(path);
    if (!response.ok) {
      return { text: '', missing: path };
    }
    return { text: await response.text() };
  } catch {
    return { text: '', missing: path };
  }
}

export async function loadDataBundle(): Promise<DataBundle> {
  const csvResults = await Promise.all(csvFiles.map(loadCsv));
  const summary = await loadText('/data/xai/XAI_RESULTS_SUMMARY.md');
  const tables = Object.fromEntries(csvResults.map((result) => [result.file, result.rows]));
  const missing = csvResults.flatMap((result) => (result.missing ? [result.missing] : []));
  if (summary.missing) {
    missing.push(summary.missing);
  }
  return { tables, missing, summaryMarkdown: summary.text };
}
