$ErrorActionPreference = "Stop"

$skills = @("axiom", "axiom-gatekeeper", "axiom-effect-research")
foreach ($skill in $skills) {
    $source = Join-Path ".agents\skills" $skill
    $destination = Join-Path ".claude\skills" $skill
    if (Test-Path $destination) {
        Remove-Item $destination -Recurse -Force
    }
    Copy-Item $source $destination -Recurse
}
