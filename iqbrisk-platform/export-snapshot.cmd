@echo off
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Node.js was not found. Install it from https://nodejs.org and reopen the command prompt.
  pause
  exit /b 1
)
node scripts\export-snapshot.mjs
if errorlevel 1 (
  echo Snapshot failed.
  pause
  exit /b 1
)
