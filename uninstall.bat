@echo off
chcp 65001 >nul 2>&1
setlocal
cd /d "%~dp0"

where node >nul 2>&1
if %ERRORLEVEL% neq 0 (
  echo [ERROR] Node.js was not found in PATH.
  pause
  exit /b 1
)

node host/cli.mjs detach >nul 2>&1
node host/cli.mjs disable-autostart >nul 2>&1
node scripts/uninstall-local.mjs %*
echo.
echo [OK] Liquid Glass UI has been cleanly detached and uninstalled.
if "%1"=="" pause
