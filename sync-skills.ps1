$ErrorActionPreference = "Stop"
node (Join-Path $PSScriptRoot "scripts/sync-skills.mjs") @args
exit $LASTEXITCODE
