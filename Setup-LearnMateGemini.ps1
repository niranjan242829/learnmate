$ErrorActionPreference = 'Stop'
$path = Join-Path $PSScriptRoot 'backend\.env'
$secret = Read-Host 'Paste your LearnMate Gemini API key (input is hidden)' -AsSecureString
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)
try {
  $key = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr).Trim()
  if ($key -notmatch '^[A-Za-z0-9_-]{20,150}$') { throw 'The entered value is not in the expected API key format.' }
  $lines = @()
  if (Test-Path -LiteralPath $path) {
    $lines = @(Get-Content -LiteralPath $path | Where-Object { $_ -notmatch '^\s*LEARNMATE_GEMINI_API_KEY\s*=' })
  }
  [IO.File]::WriteAllLines($path, [string[]]($lines + ('LEARNMATE_GEMINI_API_KEY=' + $key)))
  Write-Host 'LearnMate key saved locally. Refresh the Gemini Visual Lesson Lab.'
} finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
  $key = $null
  $secret.Dispose()
}