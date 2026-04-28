# Local Run Guide

This repo now has a working backend Python 3.11 environment at:

- `backend\.venv_local`

It also has a downloaded Flutter SDK at:

- `tools\flutter`

## 1. Run The Backend

Open PowerShell in the project root and run:

```powershell
cd "C:\Users\linux\OneDrive\Desktop\ai bias google\backend"
powershell -ExecutionPolicy Bypass -File .\run_backend.ps1
```

Expected result:

- FastAPI starts on `http://127.0.0.1:8000`
- Health check is available at `http://127.0.0.1:8000/health`

If you want to run it manually instead of the helper script:

```powershell
cd "C:\Users\linux\OneDrive\Desktop\ai bias google\backend"
.\.venv_local\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

If `--reload` gives Windows watcher or permission errors, use the safer form:

```powershell
cd "C:\Users\linux\OneDrive\Desktop\ai bias google\backend"
.\.venv_local\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000
```

## 2. Run The Frontend

Open a second PowerShell window and run:

```powershell
cd "C:\Users\linux\OneDrive\Desktop\ai bias google\frontend"
powershell -ExecutionPolicy Bypass -File .\run_frontend.ps1 `
  -ApiUrl "http://127.0.0.1:8000"
```

What the script does:

- Adds Git to PATH for Flutter
- Adds the downloaded Flutter SDK to PATH
- Creates a local writable Flutter config area under `%TEMP%\fairsight_flutter`
- Reuses `SUPABASE_URL` and `SUPABASE_ANON_KEY` from the repo `.env` automatically when available
- Runs `flutter pub get`
- Runs `flutter run -d chrome ...`

If Chrome debugging gives connection or websocket errors, use the more reliable local web server mode:

```powershell
cd "C:\Users\linux\OneDrive\Desktop\ai bias google\frontend"
powershell -ExecutionPolicy Bypass -File .\run_frontend.ps1 `
  -ApiUrl "http://127.0.0.1:8000" `
  -Device "web-server" `
  -WebHostname "127.0.0.1" `
  -WebPort 3000
```

Then open [http://127.0.0.1:3000](http://127.0.0.1:3000) in your browser manually.

## 3. If Flutter Fails

Run these commands manually in the same PowerShell window:

```powershell
$env:PATH = "C:\Program Files\Git\cmd;C:\Users\linux\OneDrive\Desktop\ai bias google\tools\flutter\bin;$env:PATH"
$env:APPDATA = "$env:TEMP\fairsight_flutter\appdata"
$env:LOCALAPPDATA = "$env:TEMP\fairsight_flutter\localappdata"
$env:PUB_CACHE = "$env:TEMP\fairsight_flutter\pub-cache"
mkdir $env:APPDATA -Force
mkdir $env:LOCALAPPDATA -Force
mkdir $env:PUB_CACHE -Force
flutter doctor -v
flutter pub get
flutter run -d chrome --dart-define=SUPABASE_URL=YOUR_SUPABASE_URL --dart-define=SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY --dart-define=API_URL=http://127.0.0.1:8000
```

## 4. Minimum Things You Must Fill In

Backend:

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_STORAGE_BUCKET`
- `SECRET_KEY`

Frontend:

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `API_URL`

## 5. What Was Verified Here

- Backend dependencies were installed successfully into `backend\.venv_local`
- `main.py` imports successfully
- `uvicorn main:app` starts successfully on `127.0.0.1:8000`
- Flutter SDK was downloaded into `tools\flutter`

## 6. What Still Depends On Your Local Shell

- Chrome or another Flutter web target being available
- Your real Supabase keys being supplied
- Flutter being allowed to create its local cache and state files from your user shell
