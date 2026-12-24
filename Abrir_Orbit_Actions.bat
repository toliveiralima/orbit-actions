@echo off
set "REL_EXE=%~dp0src-tauri\target\release\orbit-actions.exe"
set "DBG_EXE=%~dp0src-tauri\target\debug\orbit-actions.exe"
if exist "%REL_EXE%" (
  set "EXE=%REL_EXE%"
) else if exist "%DBG_EXE%" (
  set "EXE=%DBG_EXE%"
) else (
  echo [Saturnus Actio] Executavel nao encontrado. Execute: npm.cmd run tauri build -- --no-bundle
  pause
  exit /b 1
)
tasklist /FI "IMAGENAME eq orbit-actions.exe" 2>nul | find /I "orbit-actions.exe" >nul
if not errorlevel 1 (
  echo [Saturnus Actio] O aplicativo ja esta em execucao na bandeja do sistema.
  echo Feche a instancia atual pelo icone na bandeja antes de abrir uma nova.
  pause
  exit /b 0
)
start "" "%EXE%"
