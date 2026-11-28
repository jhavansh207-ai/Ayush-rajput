@echo off
echo ========================================================
echo   Pushing Ayush Rajput Portfolio to GitHub
echo ========================================================
cd /d "%~dp0"

where git >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Git is not installed or not in your PATH.
    echo Please install Git from https://git-scm.com/download/win
    echo and re-run this script.
    pause
    exit /b 1
)

echo [1/4] Initializing Git repository...
git init

echo [2/4] Staging files...
git add .

echo [3/4] Committing portfolio files...
git commit -m "Initial commit: Ayush Rajput portfolio with smooth scroll animation"

echo [4/4] Setting remote and pushing to main branch...
git branch -M main
git remote remove origin 2>nul
git remote add origin https://github.com/jhavansh207-ai/Ayush-rajput.git
git push -u origin main

echo ========================================================
echo   Push complete! Check your repository:
echo   https://github.com/jhavansh207-ai/Ayush-rajput
echo ========================================================
pause
