# Finalise la photothèque sur Windows, puis pousse uniquement la branche de contribution.
# Aucun déploiement, aucune fusion, aucun changement des originaux.
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path -Parent $PSScriptRoot)
function Run-Step([string]$program, [string[]]$arguments) {
    & $program @arguments
    if ($LASTEXITCODE -ne 0) { throw "$program a échoué ($LASTEXITCODE) : $($arguments -join ' ')" }
}
$branch = (git branch --show-current).Trim()
if ($branch -ne 'feat/phototheque-documentaire') { throw "Basculer d'abord sur feat/phototheque-documentaire." }
if (git status --porcelain) { throw "Arbre de travail non propre : sauvegarder les modifications avant le traitement." }
Run-Step python @('scripts/test-phototheque-web.py')
Run-Step python @('scripts/phototheque-web.py')
Run-Step npm.cmd @('ci','--no-audit','--no-fund')
Run-Step npm.cmd @('run','seed')
Run-Step npm.cmd @('run','validate:data')
Run-Step npm.cmd @('run','typecheck')
Run-Step npm.cmd @('run','lint')
Run-Step npm.cmd @('test')
Run-Step npm.cmd @('run','build')
# Le navigateur Playwright doit être installé ; ne pas passer en force si un test échoue.
Run-Step npm.cmd @('run','test:e2e')
Run-Step git @('add','--','public/media/phototheque','data/seed/curation.json','data/seed/corpus.json','docs/histoire/archives/acquisition/phototheque-web.json')
git diff --cached --quiet
if ($LASTEXITCODE -eq 1) {
    Run-Step git @('commit','-m','feat: intégrer les dérivés photographiques vérifiés')
} elseif ($LASTEXITCODE -ne 0) { throw "Impossible de vérifier les changements Git." }
Run-Step git @('push','origin','feat/phototheque-documentaire')
Write-Host "Photothèque générée et poussée. Revue visuelle et fusion de la PR encore requises."
