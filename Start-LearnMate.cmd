@echo off
setlocal
cd /d "%~dp0" || exit /b 1
powershell.exe -NoLogo -NoProfile -Command "$ErrorActionPreference='Stop'; $root=(Get-Location).Path; $p=Join-Path $env:LOCALAPPDATA 'Python\pythoncore-3.14-64\python.exe'; if(!(Test-Path -LiteralPath $p)){ throw 'LearnMate Python 3.14 is missing.' }; $n=(Get-Command node.exe -ErrorAction Stop).Source; function ok($url){try{(Invoke-WebRequest -UseBasicParsing -Uri $url -TimeoutSec 2).StatusCode -eq 200}catch{$false}}; $be='http://127.0.0.1:8000/health';$fe='http://127.0.0.1:5173/'; if(!(ok $be)){Start-Process -FilePath $p -ArgumentList '-B','-m','uvicorn','app.main:app','--host','127.0.0.1','--port','8000' -WorkingDirectory (Join-Path $root 'backend') -WindowStyle Hidden}; if(!(ok $fe)){Start-Process -FilePath $n -ArgumentList 'node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5173','--strictPort' -WorkingDirectory (Join-Path $root 'frontend') -WindowStyle Hidden}; for($i=0;$i -lt 20;$i++){ if((ok $be) -and (ok $fe)){Write-Host 'LearnMate ready at http://127.0.0.1:5173/'; if($env:LEARNMATE_NO_BROWSER -ne '1'){Start-Process 'http://127.0.0.1:5173/'}; exit 0}; Start-Sleep -Milliseconds 500}; throw 'LearnMate did not start. Check whether ports 5173 and 8000 are already in use.'"
set "_rc=%ERRORLEVEL%"
if not "%_rc%"=="0" if not "%LEARNMATE_NO_BROWSER%"=="1" pause
exit /b %_rc%
