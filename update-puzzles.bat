@echo off
setlocal EnableDelayedExpansion
cd /d "%~dp0scraper"

echo ============================================
echo   Puzzle Dojo - Scrape ^& Rebuild Data
echo ============================================
echo.

if not exist "node_modules" (
    echo Installing scraper dependencies...
    call npm install
    if errorlevel 1 (
        echo [ERROR] npm install failed.
        pause
        exit /b 1
    )
)

node scrape.mjs %*
if errorlevel 1 (
    echo [ERROR] scrape.mjs failed.
    pause
    exit /b 1
)

node build.mjs
if errorlevel 1 (
    echo [ERROR] build.mjs failed.
    pause
    exit /b 1
)

node check.mjs
if errorlevel 1 (
    echo [ERROR] check.mjs failed.
    pause
    exit /b 1
)

echo.
set /p "DO_PUB=Publish changes to GitHub now? (Y/N): "
if /i "!DO_PUB!"=="Y" (
    call "%~dp0publish.bat"
)
