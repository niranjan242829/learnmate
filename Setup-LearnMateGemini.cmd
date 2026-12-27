@echo off
setlocal
cd /d "%~dp0" || exit /b 1
powershell.exe -NoLogo -NoProfile -Command "$ErrorActionPreference='Stop'; $path=Join-Path (Get-Location).Path 'backend\.env'; $secret=Read-Host 'Paste your LearnMate Gemini API key (input is hidden)' -AsSecureString; $ptr=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret); try {$key=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr).Trim(); if($key -notmatch '^(?:AQ\.[A-Za-z0-9_-]{20,150}|[A-Za-z0-9_-]{20,150})$'){throw 'Expected a Gemini API key. No key was saved.'}; $lines=@(); if(Test-Path -LiteralPath $path){$lines=@(Get-Content -LiteralPath $path | Where-Object {$_ -notmatch '^\s*LEARNMATE_GEMINI_API_KEY\s*='})}; [IO.File]::WriteAllLines($path,[string[]]($lines + ('LEARNMATE_GEMINI_API_KEY=' + $key))); Write-Host 'Key saved on this laptop. Refresh LearnMate and open Parent Hub.'} finally {[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr); $key=$null; $secret.Dispose()}"
set "_rc=%ERRORLEVEL%"
pause
exit /b %_rc%
