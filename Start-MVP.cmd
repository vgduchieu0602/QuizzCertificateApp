@echo off
setlocal
cd /d "%~dp0"
if not exist node_modules\.bin\next.cmd (
  call npm.cmd ci
  if errorlevel 1 goto failed
)
if not exist .quizlab\node_modules\supabase\dist\supabase.js (
  call npm.cmd install --prefix .quizlab supabase@3.6.0 --no-audit --no-fund
  if errorlevel 1 goto failed
)
node scripts\start-local.mjs
if errorlevel 1 goto failed
echo http://127.0.0.1:3133/
call npm.cmd run dev -- --hostname 127.0.0.1 --port 3133
if errorlevel 1 goto failed
exit /b
:failed
echo Startup failed. Check Docker Desktop and README.md.
pause
exit /b 1
