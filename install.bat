@echo off
chcp 65001 >nul 2>&1
setlocal
cd /d "%~dp0"

where node >nul 2>&1
if %ERRORLEVEL% neq 0 (
  echo [ERROR] Node.js ^>= 18.18.0 was not found in PATH.
  echo Please install Node.js LTS from https://nodejs.org/ and re-run install.bat.
  pause
  exit /b 1
)

node scripts/setup.mjs %*
if %ERRORLEVEL% neq 0 (
  echo [ERROR] Setup failed with exit code %ERRORLEVEL%.
  pause
  exit /b %ERRORLEVEL%
)

if "%1"=="" pause
