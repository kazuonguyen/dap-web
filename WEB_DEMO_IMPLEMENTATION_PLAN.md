# Frontend-Only Web Demo Implementation Plan

## 1. Project And Delivery Target

This repository contains a standalone browser demo for the research repository:

```text
https://github.com/PhongLam26/multimethod_xai_crop_yield_anomalies.git
```

The demo presents the existing multi-method XAI crop-yield anomaly research through
an interactive React + Vite interface. It runs entirely in the frontend using static
CSV, PNG, markdown, and PDF artifacts copied into `public/`.

Expected local run flow:

```bash
npm install
npm run dev
```

Expected production-style verification:

```bash
npm run test
npm run build
```

## 2. Core Scope

The app uses existing validated project outputs only.

The app must:

- Load packaged static CSV and generated XAI result files from `public/data/xai/`.
- Show model performance and allow choosing the best model/protocol by metric.
- Let users explore low-yield anomaly events by crop, state, year, and season window.
- Show explainability methods: SHAP, Grouped SHAP, Group permutation, Group ablation, ALE, and LIME.
- Answer predefined research questions using existing CSV outputs.
- Support switching interface language between English and Vietnamese.
- Link and display the final paper artifact from `public/paper/final/`.

The app must not:

- Fetch realtime weather data.
- Claim operational yield forecasting.
- Retrain models during normal app usage.
- Require Python, Streamlit, database, login, cloud deployment, backend API, or external API.

## 3. Implementation Requirements

Core files:

```text
package.json
index.html
vite.config.ts
tsconfig.json
src/App.tsx
src/analytics.ts
src/data.ts
src/i18n.ts
src/main.tsx
src/styles.css
```

Static data and artifacts:

```text
public/data/xai/*.csv
public/data/xai/XAI_RESULTS_SUMMARY.md
public/figures/xai/*.png
public/paper/final/DAP_multi_final.pdf
```

Main dependencies:

```text
react
react-dom
vite
typescript
papaparse
lucide-react
recharts
vitest
```

## 4. Language Switching

The app includes a sidebar language selector:

```text
English
Vietnamese
```

Default language: `English`.

All major user-facing UI text switches language through `src/i18n.ts`, including:

- Page titles
- Sidebar labels
- Filter labels
- Metric labels
- Buttons
- Warnings
- Notes
- Research-question prompts
- Research-question answers

Technical method names remain stable:

```text
SHAP
Grouped SHAP
Group permutation
Group ablation
ALE
LIME
ExtraTrees
RMSE
MAE
R2
```

Raw CSV column names remain unchanged in data tables and downloads.

## 5. App Pages

### Overview

Shows dataset summary, key fixed findings, an anomaly chart, and:

```text
public/figures/xai/fig01_method_workflow.png
public/figures/xai/fig02_anomaly_timeline.png
```

### Model Selection

Loads:

```text
public/data/xai/model_performance.csv
```

Features:

- Filter by `target`, `protocol`, and `scope`.
- Metric selector: `rmse_t_ha`, `mae_t_ha`, `r2`.
- Best row logic:
  - Lowest value wins for `rmse_t_ha`.
  - Lowest value wins for `mae_t_ha`.
  - Highest value wins for `r2`.

The page clearly states that it selects from validated result rows and does not
load serialized model binaries.

### Anomaly Explorer

Loads:

```text
public/data/xai/anomaly_scores_all_rows.csv
public/data/xai/low_yield_anomalies.csv
```

Filters:

- Crop
- State/region
- Year
- Window
- Anomaly-only toggle

Default sorting is `trend_residual_z` ascending.

### XAI Methods

Loads the packaged XAI CSV outputs and maps methods to the correct static figures:

```text
SHAP -> fig03_shap_summary.png
Grouped SHAP -> fig04_grouped_shap.png
Group permutation / Group ablation -> fig05_group_importance.png
ALE -> fig07_ale_curves.png
Method agreement -> fig08_method_agreement.png
```

For selected events, the page shows local SHAP and LIME rows when available and
falls back to method-level/global tables when unavailable.

### Research Questions

Provides predefined research questions in English and Vietnamese:

```text
Which driver group is most important globally?
Which driver groups explain anomaly rows?
Do XAI methods agree?
Which crop-state-year events have the strongest low-yield anomalies?
Which features support heat or drought explanations?
How reliable is the residual model for diagnostic explanation?
```

Answers are computed from existing CSV outputs and include supporting rows plus
a caution that results are model-based diagnostic explanations, not causal
climate attribution.

### Paper And Export

Shows or links:

```text
public/paper/final/DAP_multi_final.pdf
```

Filtered table views provide CSV downloads. The page also shows the original
reproducibility commands from the research repository.

## 6. Error Handling

If a required CSV or markdown file is missing:

- Show a clear warning in the selected language.
- Name the missing file path.
- Keep the rest of the app usable when possible.

If a figure fails to load:

- Show a localized missing static asset message with the path.

If a filter returns no rows:

- Show a friendly empty-state message.
- Do not crash.

## 7. Acceptance Tests

Automated checks:

```bash
npm run test
npm run build
```

Automated tests cover:

- Best model selection by RMSE, MAE, and R2.
- Stable event key creation.
- Anomaly filtering and ascending residual sort.
- Research evidence derivation.
- English/Vietnamese dictionary key alignment.

Manual checks:

- `npm run dev` launches the local Vite app.
- English/Vietnamese switching updates major UI text.
- Overview displays dataset summary, key results, chart, and figures.
- Model Selection correctly chooses the best row by selected metric.
- Anomaly Explorer filters by crop, region, year, and anomaly-only mode.
- XAI Methods displays the correct table and figure for each method.
- Research Questions return non-empty answers with supporting evidence.
- Paper page links/displays the final PDF.
- No page claims realtime weather forecasting or causal proof.

## 8. Final Deliverables

```text
React + Vite frontend app
src/i18n.ts
src/data.ts
src/analytics.ts
static packaged research artifacts in public/
updated WEB_DEMO_IMPLEMENTATION_PLAN.md
```

## 9. Assumptions

- The demo is for presentation and research explanation.
- All data values and figures are treated as validated outputs from the research repository.
- The app runs locally on a laptop using Node/NPM.
- Realtime weather, mobile app, backend API, database, Python runtime, and deployment are out of scope.
