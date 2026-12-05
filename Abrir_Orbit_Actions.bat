@echo off
set "REL_EXE=%~dp0src-tauri\target\release\orbit-actions.exe"
set "DBG_EXE=%~dp0src-tauri\target\debug\orbit-actions.exe"
if exist "%REL_EXE%" (
  set "EXE=%REL_EXE%"
) else if exist "%DBG_EXE%" (
  set "EXE=%DBG_EXE%"
) else (
  echo Executavel nao encontrado. Execute: npm.cmd run tauri build -- --no-bundle
  pause
  exit /b 1
)
taskkill /IM orbit-actions.exe /F >nul 2>&1
start "" "%EXE%"
