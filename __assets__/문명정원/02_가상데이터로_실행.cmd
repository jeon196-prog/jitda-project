@echo off
setlocal
cd /d "%~dp0source"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 24 is required. Read the HTML guide first.
  pause
  exit /b 1
)
set "MUNMYEONG_LOCAL_PORT=5183"
echo Open http://127.0.0.1:5183/__local/start after the server is ready.
echo Synthetic classroom only. Press Ctrl+C to stop.
node scripts\local-game-server.mjs
if errorlevel 1 pause
endlocal
