@echo off
setlocal EnableDelayedExpansion
cd /d "%~dp0"

echo ============================================
echo   Puzzle Dojo - One-Click Git Publish
echo ============================================
echo.

where git >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Git is not installed or not on PATH.
    echo Install Git for Windows from https://git-scm.com/download/win and try again.
    pause
    exit /b 1
)

set "GIT_NAME="
for /f "delims=" %%i in ('git config user.name 2^>nul') do set "GIT_NAME=%%i"
if "!GIT_NAME!"=="" (
    set /p "GIT_NAME=Enter your Git user.name (for commits): "
    if not "!GIT_NAME!"=="" git config --global user.name "!GIT_NAME!"
)

set "GIT_EMAIL="
for /f "delims=" %%i in ('git config user.email 2^>nul') do set "GIT_EMAIL=%%i"
if "!GIT_EMAIL!"=="" (
    set /p "GIT_EMAIL=Enter your Git user.email (for commits): "
    if not "!GIT_EMAIL!"=="" git config --global user.email "!GIT_EMAIL!"
)

if not exist ".git" (
    echo Initializing git repository on branch main...
    git init -b main
    if errorlevel 1 (
        echo [ERROR] git init failed.
        pause
        exit /b 1
    )
)

set "REMOTE_URL="
for /f "delims=" %%i in ('git remote get-url origin 2^>nul') do set "REMOTE_URL=%%i"
if "!REMOTE_URL!"=="" (
    echo No 'origin' remote configured yet.
    where gh >nul 2>nul
    if not errorlevel 1 (
        set /p "USE_GH=GitHub CLI (gh) detected. Create a new public GitHub repo automatically? (Y/N): "
        if /i "!USE_GH!"=="Y" (
            set /p "REPO_NAME=Enter new repository name [puzzle-dojo]: "
            if "!REPO_NAME!"=="" set "REPO_NAME=puzzle-dojo"
            gh repo create "!REPO_NAME!" --public --source . --remote origin
            if errorlevel 1 (
                echo [WARN] gh repo create failed. You can enter a remote URL manually below.
            ) else (
                for /f "delims=" %%i in ('git remote get-url origin 2^>nul') do set "REMOTE_URL=%%i"
                for /f "delims=" %%u in ('gh api user -q .login 2^>nul') do set "GH_USER=%%u"
                if not "!GH_USER!"=="" (
                    gh api -X POST "repos/!GH_USER!/!REPO_NAME!/pages" -f build_type=workflow >nul 2>nul
                )
            )
        )
    )
    if "!REMOTE_URL!"=="" (
        echo Paste your GitHub repository URL (e.g. https://github.com/USERNAME/puzzle-dojo.git^)
        set /p "REMOTE_URL=Remote URL: "
        if "!REMOTE_URL!"=="" (
            echo [ERROR] A remote URL is required to push.
            pause
            exit /b 1
        )
        git remote add origin "!REMOTE_URL!"
        if errorlevel 1 (
            echo [ERROR] Failed to add origin remote.
            pause
            exit /b 1
        )
    )
)

set "COMMIT_MSG=%*"
if "!COMMIT_MSG!"=="" (
    set /p "COMMIT_MSG=Commit message [Update puzzles]: "
    if "!COMMIT_MSG!"=="" set "COMMIT_MSG=Update puzzles %date% %time%"
)

git add -A
git diff --cached --quiet
if not errorlevel 1 (
    echo Nothing new to commit.
) else (
    git commit -m "!COMMIT_MSG!"
    if errorlevel 1 (
        echo [ERROR] git commit failed.
        pause
        exit /b 1
    )
)

git branch -M main
echo.
echo Pushing to origin main...
git push -u origin main
if errorlevel 1 (
    echo.
    echo [ERROR] git push failed. Check your credentials/remote URL and try again.
    pause
    exit /b 1
)

echo.
echo ============================================
echo   Push succeeded.
echo ============================================
echo Remote: !REMOTE_URL!
echo One-time GitHub Pages setup:
echo   On GitHub, open Settings -^> Pages -^> Source: "GitHub Actions"
echo   Your site will be live at: https://^<your-username^>.github.io/^<repo-name^>/
echo.
pause
