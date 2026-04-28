# FairSight AI 3.0

FairSight AI 3.0 is an India-focused bias detection, auditing, explainability, and mitigation platform built for the Google Solution Challenge 2026. It helps teams inspect datasets and model outcomes for fairness risks across protected and proxy attributes such as gender, caste, religion, age, pincode, surname, and locality.

## Stack

- Frontend: Flutter 3.x for web and Android
- Backend: FastAPI on Python 3.11
- ML and fairness: `pandas`, `scikit-learn`, `fairlearn`, `shap`, `numpy`, `scipy`
- AI narratives: Gemini 1.5 Flash with DeepSeek-R1 fallback through OpenRouter
- Auth, database, storage, realtime: Supabase
- Reporting: ReportLab PDF generation

## What The App Does

- Upload CSV and JSON datasets for bias audits
- Auto-detect likely sensitive attributes and proxy variables
- Compute fairness metrics including statistical parity difference, equal opportunity difference, disparate impact ratio, and FPR/FNR gaps
- Run SHAP-based explainability and counterfactual what-if simulations
- Flag bias severity and assign a fairness score plus risk level
- Apply mitigation workflows across pre-processing, in-processing, and post-processing stages
- Generate PDF and compliance bundles for audit review
- Stream live audit progress to the Flutter dashboard through Supabase Realtime

## Project Layout

- [backend](C:/Users/linux/OneDrive/Desktop/ai%20bias%20google/backend)
- [frontend](C:/Users/linux/OneDrive/Desktop/ai%20bias%20google/frontend)
- [supabase/schema.sql](C:/Users/linux/OneDrive/Desktop/ai%20bias%20google/supabase/schema.sql)
- [render.yaml](C:/Users/linux/OneDrive/Desktop/ai%20bias%20google/render.yaml)

## Environment Variables

Set these in `.env` before running the backend:

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_STORAGE_BUCKET`
- `GEMINI_API_KEY`
- `OPENROUTER_API_KEY`
- `SECRET_KEY`
- `DPDP_STRICT_MODE`
- `MAX_INTERSECTION_DEPTH`
- `BACKEND_CORS_ORIGINS`

The frontend expects:

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `API_URL`

## Local Run

### Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
flutter pub get
flutter run -d chrome --dart-define=SUPABASE_URL=... --dart-define=SUPABASE_ANON_KEY=... --dart-define=API_URL=http://localhost:8000
```

## Demo Flow

1. Sign in with Google or email/password.
2. Open `New Audit` and upload a CSV or JSON dataset.
3. Configure the target column and sensitive features.
4. Start analysis and watch the 10-step live processing view.
5. Open the report tabs for metrics, proxies, SHAP, intersectional bias, compliance, and what-if simulation.
6. Apply mitigation and compare before versus after results.

## Notes

- The backend uses Supabase Auth bearer tokens for protected routes.
- Realtime progress depends on the `audits` table being added to `supabase_realtime`.
- The app supports a demo mode banner and sample dataset shortcut for faster presentations.
