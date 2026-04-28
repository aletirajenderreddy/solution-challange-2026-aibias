param(
    [string]$BindHost = "127.0.0.1",
    [int]$Port = 8000
)

$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $PSScriptRoot
$venvPython = Join-Path $PSScriptRoot ".venv_local\Scripts\python.exe"

if (-not (Test-Path $venvPython)) {
    throw "Backend virtual environment not found at $venvPython. Create it first or rerun the backend setup steps."
}

Push-Location $PSScriptRoot
try {
    & $venvPython -m uvicorn main:app --host $BindHost --port $Port
}
finally {
    Pop-Location
}
