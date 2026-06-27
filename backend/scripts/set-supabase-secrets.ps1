# Push server secrets from supabase/functions/.env to the linked Supabase
# project. Skips blank values, comments, and the locally-only SUPABASE_URL /
# SUPABASE_SERVICE_ROLE_KEY (those are injected by the hosted runtime).
#
# Run from the backend/ directory (paths are relative to it).
# Usage:  cd backend; pwsh scripts/set-supabase-secrets.ps1
#         cd backend; pwsh scripts/set-supabase-secrets.ps1 -EnvFile supabase/functions/.env

param(
  [string]$EnvFile = "supabase/functions/.env"
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path $EnvFile)) {
  Write-Error "Env file not found: $EnvFile  (copy supabase/functions/.env.example first)"
}

# Never push these — the hosted runtime provides them.
$skip = @("SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_ANON_KEY")

$pairs = @()
foreach ($line in Get-Content $EnvFile) {
  $trimmed = $line.Trim()
  if ($trimmed -eq "" -or $trimmed.StartsWith("#")) { continue }
  $idx = $trimmed.IndexOf("=")
  if ($idx -lt 1) { continue }
  $name = $trimmed.Substring(0, $idx).Trim()
  $value = $trimmed.Substring($idx + 1).Trim().Trim('"').Trim("'")
  if ($value -eq "") { continue }
  if ($skip -contains $name) {
    Write-Host "skip   $name (runtime-provided)" -ForegroundColor DarkGray
    continue
  }
  $pairs += "$name=$value"
  Write-Host "set    $name" -ForegroundColor Green
}

if ($pairs.Count -eq 0) {
  Write-Host "Nothing to push (all values blank or skipped)." -ForegroundColor Yellow
  exit 0
}

& supabase secrets set @pairs
