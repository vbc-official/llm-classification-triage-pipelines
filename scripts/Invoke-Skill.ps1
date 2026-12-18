<#
.SYNOPSIS
PowerShell runner for standalone skill repository llm-classification-triage-pipelines.
#>
[CmdletBinding()]
param(
    [ValidateSet('Info', 'Checklist', 'Template', 'Validate', 'InstallLocal')]
    [string]$Mode = 'Info',
    [string]$Path = '',
    [string]$TargetDir = '.agents/skills/llm-classification-triage-pipelines'
)

$ErrorActionPreference = 'Stop'
$SkillId = '196'
$SkillSlug = 'llm-classification-triage-pipelines'
$RepoUrl = 'https://github.com/vbc-official/llm-classification-triage-pipelines.git'

$RequiredInputs = @(
    @{ Field = 'Label Taxonomy'; Detail = 'Exact category IDs, definitions, inclusion/exclusion rules, and priority levels.' },
    @{ Field = 'Labeled Gold Sample'; Detail = '100 to 500 historical items labeled by domain experts (including rare classes).' },
    @{ Field = 'Cost & Latency SLA'; Detail = 'Throughput (items/sec), latency target, and cost ceiling per 1,000 items.' },
    @{ Field = 'Escalation Rules'; Detail = 'Cost of false negatives (for example, missed urgent security/billing issue).' }
)
$Checklist = @(
    'Documented label taxonomy with inclusion/exclusion boundary rules.',
    'Preprocessing normalizer (signature/quote stripping + deterministic pre-filters).',
    'Strict-enum structured classifier with confidence escalation.',
    'Per-class precision/recall and confusion-matrix evaluation report.'
)

switch ($Mode) {
    'Info' {
        [PSCustomObject]@{
            Id = $SkillId
            Slug = $SkillSlug
            Title = 'High-Accuracy Ticket Classification and Routing Pipelines'
            Category = 'AI, LLM & Agent Engineering'
            RequiredInputs = $RequiredInputs.Count
            ChecklistItems = $Checklist.Count
            CloneCommand = "git clone $RepoUrl $TargetDir"
        } | Format-List
    }
    'Checklist' {
        for ($i = 0; $i -lt $Checklist.Count; $i++) {
            Write-Output ("{0}. [ ] {1}" -f ($i + 1), $Checklist[$i])
        }
    }
    'Template' {
        $outPath = if ($Path) { $Path } else { "$SkillSlug-input.json" }
        $tpl = [ordered]@{}
        foreach ($item in $RequiredInputs) { $tpl[$item.Field] = '' }
        $tpl | ConvertTo-Json -Depth 4 | Set-Content -Path $outPath -Encoding UTF8
        Write-Output "Created template at $outPath"
    }
    'Validate' {
        if (-not $Path -or -not (Test-Path $Path)) { throw "Provide an existing JSON file via -Path." }
        $payload = Get-Content -Path $Path -Raw -Encoding UTF8 | ConvertFrom-Json
        $missing = @()
        $present = @()
        foreach ($item in $RequiredInputs) {
            $f = $item.Field
            $val = $payload.$f
            if ($null -eq $val -or [string]::IsNullOrWhiteSpace([string]$val)) { $missing += $f } else { $present += $f }
        }
        [PSCustomObject]@{ Skill = $SkillSlug; Ready = ($missing.Count -eq 0); Present = $present; Missing = $missing } | ConvertTo-Json -Depth 4
        if ($missing.Count -gt 0) { exit 2 }
    }
    'InstallLocal' {
        git clone $RepoUrl $TargetDir
    }
}
