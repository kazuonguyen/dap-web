import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  BookOpen,
  Brain,
  CheckCircle2,
  Database,
  Download,
  FileQuestion,
  FileText,
  Gauge,
  Globe2,
  Leaf,
  Search,
  Table2,
  ThermometerSun,
  TrendingDown,
  Waves,
  type LucideIcon,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  boolValue,
  deriveResearchEvidence,
  eventKey,
  filterAnomalyRows,
  numericValue,
  rowsToCsv,
  selectBestModel,
  textValue,
  topBy,
  uniqueOptions,
  type Metric,
  type ResearchQuestionId,
} from './analytics';
import { assetPaths, csvFiles, loadDataBundle, type DataBundle, type DataRow } from './data';
import { t, type Language } from './i18n';

type PageId = 'overview' | 'model' | 'anomaly' | 'xai' | 'research' | 'paper';

const pages: Array<{ id: PageId; labelKey: string; subtitleKey: string; Icon: LucideIcon }> = [
  { id: 'overview', labelKey: 'overview', subtitleKey: 'overviewSubtitle', Icon: Globe2 },
  { id: 'model', labelKey: 'modelSelection', subtitleKey: 'modelSubtitle', Icon: Gauge },
  { id: 'anomaly', labelKey: 'anomalyExplorer', subtitleKey: 'anomalySubtitle', Icon: Search },
  { id: 'xai', labelKey: 'xaiMethods', subtitleKey: 'xaiSubtitle', Icon: Brain },
  { id: 'research', labelKey: 'researchQuestions', subtitleKey: 'researchSubtitle', Icon: FileQuestion },
  { id: 'paper', labelKey: 'paperExport', subtitleKey: 'paperSubtitle', Icon: BookOpen },
];

const researchQuestions: Array<{ id: ResearchQuestionId; labelKey: string; answerKey: string }> = [
  { id: 'global_driver', labelKey: 'qGlobalDriver', answerKey: 'aGlobalDriver' },
  { id: 'anomaly_drivers', labelKey: 'qAnomalyDrivers', answerKey: 'aAnomalyDrivers' },
  { id: 'method_agreement', labelKey: 'qMethodAgreement', answerKey: 'aMethodAgreement' },
  { id: 'strongest_events', labelKey: 'qStrongestEvents', answerKey: 'aStrongestEvents' },
  { id: 'heat_drought_features', labelKey: 'qHeatDroughtFeatures', answerKey: 'aHeatDroughtFeatures' },
  { id: 'model_reliability', labelKey: 'qModelReliability', answerKey: 'aModelReliability' },
];

const methodOptions = [
  'SHAP',
  'Grouped SHAP',
  'Group permutation',
  'Group ablation',
  'ALE',
  'LIME',
  'Method agreement',
];

const weatherFeatureKeys = [
  'rain_sum',
  'rain_mean',
  'dry_days_1mm',
  'max_dry_spell_1mm',
  'heat_days_30',
  'heat_days_35',
  'heatwave_events_3d_30',
  'heat_degree_days_30',
  'hot_dry_days_30_1mm',
  'frost_days_0',
  'cold_days_5',
  'min_tmin',
  'heavy_rain_days_20',
  'max_3day_rain',
  'radiation_sum',
  'radiation_mean',
];

export default function App() {
  const [lang, setLang] = useState<Language>('en');
  const [activePage, setActivePage] = useState<PageId>('overview');
  const [bundle, setBundle] = useState<DataBundle | null>(null);

  useEffect(() => {
    loadDataBundle().then(setBundle);
  }, []);

  const page = pages.find((item) => item.id === activePage) ?? pages[0];
  const tables = bundle?.tables ?? {};

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            <Leaf size={26} aria-hidden="true" />
          </div>
          <div>
            <h1>{t(lang, 'appTitle')}</h1>
            <p>{t(lang, 'appSubtitle')}</p>
          </div>
        </div>

        <div className="sidebar-section">
          <label className="field dark">
            <span>{t(lang, 'language')}</span>
            <select value={lang} onChange={(event) => setLang(event.target.value as Language)}>
              <option value="en">{t(lang, 'english')}</option>
              <option value="vi">{t(lang, 'vietnamese')}</option>
            </select>
          </label>
        </div>

        <nav className="nav">
          {pages.map(({ id, labelKey, Icon }) => (
            <button
              key={id}
              className={activePage === id ? 'active' : ''}
              type="button"
              onClick={() => setActivePage(id)}
            >
              <Icon size={18} aria-hidden="true" />
              <span>{t(lang, labelKey)}</span>
            </button>
          ))}
        </nav>

        <SidebarStatus lang={lang} bundle={bundle} />
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <p className="eyebrow">{t(lang, 'diagnostics')}</p>
            <h1>{t(lang, page.labelKey)}</h1>
            <p>{t(lang, page.subtitleKey)}</p>
          </div>
          <div className="topbar-badge">
            <CheckCircle2 size={18} aria-hidden="true" />
            <span>{t(lang, bundle ? 'dataReady' : 'loading')}</span>
          </div>
        </header>

        {!bundle ? (
          <div className="loading-panel">
            <Activity size={24} aria-hidden="true" />
            <span>{t(lang, 'loading')}</span>
          </div>
        ) : (
          <div className="page">
            {bundle.missing.length > 0 && <MissingFiles lang={lang} paths={bundle.missing} />}
            {activePage === 'overview' && <OverviewPage lang={lang} tables={tables} />}
            {activePage === 'model' && <ModelPage lang={lang} rows={tables['model_performance.csv'] ?? []} />}
            {activePage === 'anomaly' && (
              <AnomalyPage lang={lang} rows={tables['anomaly_scores_all_rows.csv'] ?? []} />
            )}
            {activePage === 'xai' && <XaiPage lang={lang} tables={tables} />}
            {activePage === 'research' && <ResearchPage lang={lang} tables={tables} />}
            {activePage === 'paper' && <PaperPage lang={lang} bundle={bundle} tables={tables} />}
          </div>
        )}
      </main>
    </div>
  );
}

function SidebarStatus({ lang, bundle }: { lang: Language; bundle: DataBundle | null }) {
  const loadedTables = bundle ? Object.values(bundle.tables).filter((rows) => rows.length > 0).length : 0;
  const missing = bundle?.missing.length ?? 0;

  return (
    <div className="sidebar-status">
      <div>
        <span>{t(lang, 'status')}</span>
        <strong>{missing > 0 ? t(lang, 'missing') : t(lang, 'available')}</strong>
      </div>
      <div>
        <span>{t(lang, 'csvTables')}</span>
        <strong>
          {loadedTables}/{csvFiles.length}
        </strong>
      </div>
      <p>{t(lang, 'staticOnly')}</p>
    </div>
  );
}

function MissingFiles({ lang, paths }: { lang: Language; paths: string[] }) {
  return (
    <section className="warning">
      <AlertTriangle size={20} aria-hidden="true" />
      <div>
        <strong>{t(lang, 'missingFiles')}</strong>
        <ul>
          {paths.map((path) => (
            <li key={path}>{path}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function OverviewPage({ lang, tables }: PageProps) {
  const summaryRows = tables['dataset_summary.csv'] ?? [];
  const performanceRows = tables['model_performance.csv'] ?? [];
  const agreementRows = tables['method_agreement_matrix.csv'] ?? [];
  const anomalyChart = summaryRows.map((row) => ({
    crop: textValue(row, 'crop'),
    anomalies: numericValue(row, 'low_yield_anomalies'),
    observations: numericValue(row, 'observations'),
  }));
  const residual = performanceRows.find(
    (row) =>
      textValue(row, 'target') === 'trend_residual_t_ha' &&
      textValue(row, 'scope') === 'all_rows' &&
      textValue(row, 'protocol') === 'forward_time_train_1990_2015_test_2016_2025',
  );
  const globalAgreement = agreementRows.find((row) => textValue(row, 'scope') === 'global');
  const anomalyAgreement = agreementRows.find((row) => textValue(row, 'scope') === 'anomaly');

  return (
    <>
      <section className="hero-panel">
        <div className="hero-copy">
          <p className="eyebrow">{t(lang, 'summary')}</p>
          <h2>{t(lang, 'overviewTitle')}</h2>
          <div className="chip-row">
            <Chip icon={Database} label={t(lang, 'processedRows')} value="1,257" />
            <Chip icon={TrendingDown} label={t(lang, 'lowYieldAnomalies')} value="214" />
            <Chip icon={ThermometerSun} label={t(lang, 'globalDriver')} value={textValue(globalAgreement ?? {}, 'consensus_driver') || 'heat'} />
            <Chip icon={Waves} label={t(lang, 'anomalyDrivers')} value={textValue(anomalyAgreement ?? {}, 'consensus_driver') || 'drought; heat'} />
          </div>
        </div>
        <div className="hero-metrics">
          <MetricCard label={t(lang, 'yearRange')} value="1990-2025" />
          <MetricCard label={t(lang, 'crops')} value="Barley, Canola, Oats, Wheat" />
          <MetricCard label={t(lang, 'residualR2')} value={residual ? numericValue(residual, 'r2').toFixed(3) : '0.091'} />
          <MetricCard label={t(lang, 'residualRmse')} value={residual ? `${numericValue(residual, 'rmse_t_ha').toFixed(3)} t/ha` : '0.431 t/ha'} />
        </div>
      </section>

      <section className="content-grid">
        <Panel title={t(lang, 'datasetSummary')} icon={Table2}>
          <TableView lang={lang} rows={summaryRows} maxRows={8} />
        </Panel>
        <Panel title={t(lang, 'lowYieldAnomalies')} icon={BarChart3}>
          <div className="chart-panel" aria-label={t(lang, 'lowYieldAnomalies')}>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={anomalyChart}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="crop" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="anomalies" fill="#2f7d72" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </section>

      <section className="figure-grid">
        <AssetImage lang={lang} path={assetPaths.figureWorkflow} alt="XAI method workflow" />
        <AssetImage lang={lang} path={assetPaths.figureTimeline} alt="Anomaly timeline" />
      </section>
    </>
  );
}

function ModelPage({ lang, rows }: { lang: Language; rows: DataRow[] }) {
  const [target, setTarget] = useState('');
  const [protocol, setProtocol] = useState('');
  const [scope, setScope] = useState('');
  const [metric, setMetric] = useState<Metric>('rmse_t_ha');

  const filtered = rows.filter((row) => {
    if (target && textValue(row, 'target') !== target) return false;
    if (protocol && textValue(row, 'protocol') !== protocol) return false;
    if (scope && textValue(row, 'scope') !== scope) return false;
    return true;
  });
  const best = selectBestModel(filtered, metric);
  const chartRows = filtered.map((row, index) => ({
    name: `${index + 1}`,
    metric: numericValue(row, metric),
    model: textValue(row, 'model'),
    scope: textValue(row, 'scope'),
  }));

  return (
    <>
      <Panel title={t(lang, 'filters')} icon={Search}>
        <div className="filters four">
          <SelectField lang={lang} label={t(lang, 'filterTarget')} value={target} options={uniqueOptions(rows, 'target')} onChange={setTarget} />
          <SelectField lang={lang} label={t(lang, 'filterProtocol')} value={protocol} options={uniqueOptions(rows, 'protocol')} onChange={setProtocol} />
          <SelectField lang={lang} label={t(lang, 'filterScope')} value={scope} options={uniqueOptions(rows, 'scope')} onChange={setScope} />
          <MetricSelector lang={lang} value={metric} onChange={setMetric} />
        </div>
      </Panel>

      <p className="guardrail">{t(lang, 'modelNote')}</p>

      {best && (
        <section className="hero-panel split">
          <div>
            <p className="eyebrow">{t(lang, 'bestValidatedRow')}</p>
            <h2>{textValue(best, 'model')}</h2>
            <div className="chip-row">
              <Chip icon={Gauge} label={t(lang, 'metric')} value={metric} />
              <Chip icon={BarChart3} label={t(lang, 'score')} value={formatNumber(numericValue(best, metric), 3)} />
              <Chip icon={Database} label={t(lang, 'filterScope')} value={textValue(best, 'scope')} />
            </div>
          </div>
          <div className="score-stack">
            <MetricCard label="R2" value={formatNumber(numericValue(best, 'r2'), 3)} />
            <MetricCard label="RMSE" value={formatNumber(numericValue(best, 'rmse_t_ha'), 3)} />
            <MetricCard label="MAE" value={formatNumber(numericValue(best, 'mae_t_ha'), 3)} />
          </div>
        </section>
      )}

      <section className="content-grid">
        <Panel title={t(lang, 'score')} icon={BarChart3}>
          <div className="chart-panel">
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={chartRows}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="metric" fill="#4f6f9f" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title={t(lang, 'table')} icon={Table2} action={<DownloadButton lang={lang} rows={filtered} filename="model_performance_filtered.csv" />}>
          <TableView lang={lang} rows={filtered} />
        </Panel>
      </section>
    </>
  );
}

function AnomalyPage({ lang, rows }: { lang: Language; rows: DataRow[] }) {
  const [crop, setCrop] = useState('');
  const [region, setRegion] = useState('');
  const [year, setYear] = useState('');
  const [windowName, setWindowName] = useState('');
  const [anomalyOnly, setAnomalyOnly] = useState(true);
  const [selectedKey, setSelectedKey] = useState('');

  const filtered = useMemo(
    () => filterAnomalyRows(rows, { crop, region, year, window: windowName, anomalyOnly }),
    [rows, crop, region, year, windowName, anomalyOnly],
  );
  const selected = filtered.find((row) => eventKey(row) === selectedKey) ?? filtered[0];
  const strongest = filtered.slice(0, 5);
  const anomalyCount = filtered.filter((row) => boolValue(row, 'is_low_yield_anomaly')).length;

  return (
    <>
      <Panel title={t(lang, 'filters')} icon={Search} action={<DownloadButton lang={lang} rows={filtered} filename="anomaly_rows_filtered.csv" />}>
        <div className="filters five">
          <SelectField lang={lang} label={t(lang, 'crop')} value={crop} options={uniqueOptions(rows, 'crop')} onChange={setCrop} />
          <SelectField lang={lang} label={t(lang, 'region')} value={region} options={uniqueOptions(rows, 'region')} onChange={setRegion} />
          <SelectField lang={lang} label={t(lang, 'year')} value={year} options={uniqueOptions(rows, 'year')} onChange={setYear} />
          <SelectField lang={lang} label={t(lang, 'window')} value={windowName} options={uniqueOptions(rows, 'window')} onChange={setWindowName} />
          <label className="toggle">
            <input type="checkbox" checked={anomalyOnly} onChange={(event) => setAnomalyOnly(event.target.checked)} />
            <span>{t(lang, 'anomalyOnly')}</span>
          </label>
        </div>
      </Panel>

      <div className="metric-grid">
        <MetricCard label={t(lang, 'rows')} value={String(filtered.length)} />
        <MetricCard label={t(lang, 'lowYieldAnomalies')} value={String(anomalyCount)} />
        <MetricCard label={t(lang, 'anomalyRate')} value={filtered.length ? `${((anomalyCount / filtered.length) * 100).toFixed(1)}%` : '0%'} />
        <MetricCard label={t(lang, 'strongestEvent')} value={selected ? formatNumber(numericValue(selected, 'trend_residual_z'), 2) : 'n/a'} />
      </div>

      {filtered.length === 0 ? (
        <EmptyState lang={lang} />
      ) : (
        <>
          <section className="event-strip">
            {strongest.map((row) => (
              <button
                key={eventKey(row)}
                type="button"
                className={selected && eventKey(selected) === eventKey(row) ? 'active' : ''}
                onClick={() => setSelectedKey(eventKey(row))}
              >
                <span>{textValue(row, 'crop')} · {textValue(row, 'region')}</span>
                <strong>{textValue(row, 'year')}</strong>
                <em>z={formatNumber(numericValue(row, 'trend_residual_z'), 2)}</em>
              </button>
            ))}
          </section>

          <label className="field wide">
            <span>{t(lang, 'event')}</span>
            <select value={selected ? eventKey(selected) : ''} onChange={(event) => setSelectedKey(event.target.value)}>
              {filtered.slice(0, 300).map((row) => (
                <option key={eventKey(row)} value={eventKey(row)}>
                  {eventKey(row)} | z={formatNumber(numericValue(row, 'trend_residual_z'), 2)}
                </option>
              ))}
            </select>
          </label>

          {selected && <EventDetails lang={lang} row={selected} />}

          <Panel title={t(lang, 'table')} icon={Table2}>
            <TableView lang={lang} rows={filtered} maxRows={80} />
          </Panel>
        </>
      )}
    </>
  );
}

function XaiPage({ lang, tables }: PageProps) {
  const [method, setMethod] = useState(methodOptions[0]);
  const anomalies = tables['low_yield_anomalies.csv'] ?? [];
  const [selectedKey, setSelectedKey] = useState('');
  const selected = anomalies.find((row) => eventKey(row) === selectedKey) ?? anomalies[0];

  const methodTableName = methodTable(method);
  const methodRows = tables[methodTableName] ?? [];
  const figure = methodFigure(method);
  const localShap = selected
    ? topBy((tables['shap_local_anomaly_values.csv'] ?? []).filter((row) => textValue(row, 'event_key') === eventKey(selected)), 'abs_shap_value', 10)
    : [];
  const localLime = selected
    ? topBy((tables['lime_event_explanations.csv'] ?? []).filter((row) => textValue(row, 'event_key') === eventKey(selected)), 'abs_lime_weight', 10)
    : [];

  return (
    <>
      <Panel title={t(lang, 'method')} icon={Brain}>
        <Segmented value={method} options={methodOptions} onChange={setMethod} />
      </Panel>

      <label className="field wide">
        <span>{t(lang, 'event')}</span>
        <select value={selected ? eventKey(selected) : ''} onChange={(event) => setSelectedKey(event.target.value)}>
          {anomalies.slice(0, 300).map((row) => (
            <option key={eventKey(row)} value={eventKey(row)}>
              {eventKey(row)}
            </option>
          ))}
        </select>
      </label>

      <section className="content-grid">
        <Panel title={t(lang, 'figures')} icon={BarChart3}>
          {figure ? <AssetImage lang={lang} path={figure} alt={`${method} figure`} /> : <EmptyState lang={lang} />}
        </Panel>
        <Panel
          title={`${t(lang, 'methodOutput')}: ${method}`}
          icon={Table2}
          action={<DownloadButton lang={lang} rows={methodRows} filename={`${methodTableName.replace('.csv', '')}_view.csv`} />}
        >
          <TableView lang={lang} rows={methodRows} maxRows={45} />
        </Panel>
      </section>

      <Panel title={t(lang, 'localEvidence')} icon={Search}>
        {localShap.length === 0 && localLime.length === 0 && <p className="guardrail">{t(lang, 'fallbackLocal')}</p>}
        <div className="content-grid">
          <div>
            <h3>SHAP</h3>
            <TableView lang={lang} rows={localShap} maxRows={10} />
          </div>
          <div>
            <h3>LIME</h3>
            <TableView lang={lang} rows={localLime} maxRows={10} />
          </div>
        </div>
      </Panel>
    </>
  );
}

function ResearchPage({ lang, tables }: PageProps) {
  const [questionId, setQuestionId] = useState<ResearchQuestionId>('global_driver');
  const selected = researchQuestions.find((question) => question.id === questionId)!;
  const evidence = deriveResearchEvidence(questionId, tables);
  const answer = t(lang, selected.answerKey, {
    primary: evidence.primary || 'n/a',
    secondary: evidence.secondary || 'n/a',
  });

  return (
    <section className="research-layout">
      <Panel title={t(lang, 'selectQuestion')} icon={FileQuestion}>
        <div className="question-list">
          {researchQuestions.map((question) => (
            <button
              key={question.id}
              type="button"
              className={question.id === questionId ? 'active' : ''}
              onClick={() => setQuestionId(question.id)}
            >
              {t(lang, question.labelKey)}
            </button>
          ))}
        </div>
      </Panel>

      <div>
        <section className="answer-panel">
          <p className="eyebrow">{t(lang, 'evidence')}</p>
          <h2>{t(lang, selected.labelKey)}</h2>
          <p>{answer}</p>
          <p className="caution">{t(lang, 'caution')}</p>
        </section>

        <Panel
          title={t(lang, 'supportingRows')}
          icon={Table2}
          action={<DownloadButton lang={lang} rows={evidence.rows} filename={`${questionId}_supporting_rows.csv`} />}
        >
          <TableView lang={lang} rows={evidence.rows} maxRows={20} />
        </Panel>
      </div>
    </section>
  );
}

function PaperPage({ lang, bundle, tables }: { lang: Language; bundle: DataBundle; tables: Record<string, DataRow[]> }) {
  return (
    <>
      <section className="hero-panel split">
        <div>
          <p className="eyebrow">{t(lang, 'paperTitle')}</p>
          <h2>DAP_multi_final.pdf</h2>
          <div className="chip-row">
            <Chip icon={FileText} label="PDF" value={t(lang, 'available')} />
            <Chip icon={Database} label={t(lang, 'csvTables')} value={String(Object.keys(tables).length)} />
          </div>
        </div>
        <a className="button-link large" href={assetPaths.paper} target="_blank" rel="noreferrer">
          <FileText size={18} aria-hidden="true" />
          {t(lang, 'openPdf')}
        </a>
      </section>

      <iframe className="pdf-frame" src={assetPaths.paper} title={t(lang, 'paperTitle')} />

      <section className="content-grid">
        <Panel title={t(lang, 'reproducibility')} icon={Activity}>
          <pre>{`python scripts/run_xai_pipeline.py
python scripts/build_paper_assets.py
python scripts/package_overleaf.py
python scripts/validate_xai_outputs.py`}</pre>
        </Panel>
        <Panel title={t(lang, 'rawSummary')} icon={FileText}>
          <pre className="markdown-preview">{bundle.summaryMarkdown || t(lang, 'emptyState')}</pre>
        </Panel>
      </section>
    </>
  );
}

type PageProps = {
  lang: Language;
  tables: Record<string, DataRow[]>;
};

function Panel({
  title,
  icon: Icon,
  action,
  children,
}: {
  title: string;
  icon: LucideIcon;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="panel">
      <div className="panel-header">
        <h2>
          <Icon size={18} aria-hidden="true" />
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="metric-card">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function Chip({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return (
    <div className="chip">
      <Icon size={16} aria-hidden="true" />
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function MetricSelector({ lang, value, onChange }: { lang: Language; value: Metric; onChange: (value: Metric) => void }) {
  const options: Metric[] = ['rmse_t_ha', 'mae_t_ha', 'r2'];
  return (
    <div className="field">
      <span>{t(lang, 'metric')}</span>
      <Segmented value={value} options={options} onChange={(next) => onChange(next as Metric)} />
    </div>
  );
}

function Segmented({ value, options, onChange }: { value: string; options: string[]; onChange: (value: string) => void }) {
  return (
    <div className="segmented">
      {options.map((option) => (
        <button key={option} type="button" className={value === option ? 'active' : ''} onClick={() => onChange(option)}>
          {option}
        </button>
      ))}
    </div>
  );
}

function SelectField({
  lang,
  label,
  value,
  options,
  onChange,
}: {
  lang: Language;
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">{t(lang, 'all')}</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

function EventDetails({ lang, row }: { lang: Language; row: DataRow }) {
  const detailMap = [
    [t(lang, 'country'), textValue(row, 'country')],
    [t(lang, 'region'), textValue(row, 'region')],
    [t(lang, 'crop'), textValue(row, 'crop')],
    [t(lang, 'year'), textValue(row, 'year')],
    [t(lang, 'window'), textValue(row, 'window')],
    [t(lang, 'yield'), `${formatNumber(numericValue(row, 'yield_t_ha'), 3)} t/ha`],
    [t(lang, 'trendYield'), `${formatNumber(numericValue(row, 'trend_yield_t_ha'), 3)} t/ha`],
    [t(lang, 'trendResidual'), formatNumber(numericValue(row, 'trend_residual_t_ha'), 3)],
    [t(lang, 'residualZ'), formatNumber(numericValue(row, 'trend_residual_z'), 3)],
    [t(lang, 'anomalyFlag'), boolValue(row, 'is_low_yield_anomaly') ? t(lang, 'yes') : t(lang, 'no')],
  ];
  const features = weatherFeatureKeys.filter((key) => row[key] !== undefined);

  return (
    <section className="content-grid">
      <Panel title={t(lang, 'selectedEvent')} icon={TrendingDown}>
        <dl className="detail-list">
          {detailMap.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </Panel>
      <Panel title={t(lang, 'weatherFeatures')} icon={ThermometerSun}>
        <dl className="detail-list">
          {features.map((key) => (
            <div key={key}>
              <dt>{key}</dt>
              <dd>{typeof row[key] === 'number' ? formatNumber(numericValue(row, key), 3) : textValue(row, key)}</dd>
            </div>
          ))}
        </dl>
      </Panel>
    </section>
  );
}

function TableView({ lang, rows, maxRows = 30 }: { lang: Language; rows: DataRow[]; maxRows?: number }) {
  if (rows.length === 0) {
    return <EmptyState lang={lang} />;
  }
  const shown = rows.slice(0, maxRows);
  const columns = Object.keys(shown[0]);
  return (
    <div className="table-shell">
      <div className="table-meta">
        <span>{t(lang, 'showingRows', { count: String(rows.length) })}</span>
        {rows.length > maxRows && <span>{t(lang, 'topRowsOnly', { count: String(maxRows) })}</span>}
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column}>{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((row, index) => (
              <tr key={index}>
                {columns.map((column) => (
                  <td key={column}>{formatCell(row[column])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function EmptyState({ lang }: { lang: Language }) {
  return <p className="empty">{t(lang, 'emptyState')}</p>;
}

function DownloadButton({ lang, rows, filename }: { lang: Language; rows: DataRow[]; filename: string }) {
  function download() {
    const csv = rowsToCsv(rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const href = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = href;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(href);
  }

  return (
    <button className="button" type="button" onClick={download} disabled={rows.length === 0}>
      <Download size={16} aria-hidden="true" />
      {t(lang, 'downloadCsv')}
    </button>
  );
}

function AssetImage({ lang, path, alt }: { lang: Language; path: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return <p className="warning inline">{t(lang, 'staticAssetMissing', { path })}</p>;
  }
  return (
    <figure className="figure">
      <img src={path} alt={alt} onError={() => setFailed(true)} />
    </figure>
  );
}

function methodTable(method: string): string {
  if (method === 'SHAP') return 'shap_feature_ranking.csv';
  if (method === 'Grouped SHAP') return 'grouped_shap_summary.csv';
  if (method === 'Group permutation') return 'group_permutation_importance.csv';
  if (method === 'Group ablation') return 'group_ablation_importance.csv';
  if (method === 'ALE') return 'ale_curves.csv';
  if (method === 'LIME') return 'lime_event_explanations.csv';
  return 'method_agreement_matrix.csv';
}

function methodFigure(method: string): string | undefined {
  if (method === 'SHAP') return assetPaths.figureShap;
  if (method === 'Grouped SHAP') return assetPaths.figureGroupedShap;
  if (method === 'Group permutation' || method === 'Group ablation') return assetPaths.figureGroupImportance;
  if (method === 'ALE') return assetPaths.figureAle;
  if (method === 'Method agreement') return assetPaths.figureAgreement;
  return undefined;
}

function formatCell(value: unknown): string {
  if (value === null || value === undefined) {
    return '';
  }
  if (typeof value === 'number') {
    return Number.isInteger(value) ? String(value) : formatNumber(value, 4);
  }
  return String(value);
}

function formatNumber(value: number, digits: number): string {
  if (!Number.isFinite(value)) {
    return '0';
  }
  return value.toLocaleString(undefined, {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  });
}
