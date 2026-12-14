@echo off
setlocal
cd /d "%~dp0"
set "LOCAL_NODE=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
if exist "%LOCAL_NODE%" (
  "%LOCAL_NODE%" scripts\local-game-server.mjs
) else (
  node scripts\local-game-server.mjs
)
if errorlevel 1 pause
endlocal
