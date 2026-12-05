@echo off
set "EXE=%~dp0src-tauri\target\debug\orbit-actions.exe"
if not exist "%EXE%" (
  echo Executavel nao encontrado em "%EXE%". Execute: npm.cmd run tauri build -- --debug --no-bundle
  pause
  exit /b 1
)
taskkill /IM orbit-actions.exe /F >nul 2>&1
start "" "%EXE%"
