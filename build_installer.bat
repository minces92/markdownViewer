@echo off
echo ==========================================
echo   Markdown Viewer Lite - One-Click Build
echo ==========================================
echo.

echo [1/3] Checking for Node.js...
node -v >nul 2>&1
if %errorlevel% neq 0 (
    echo Error: Node.js is not installed. Please install Node.js first.
    pause
    exit /b 1
)
echo Node.js is installed.
echo.

echo [2/3] Installing Dependencies (npm install)...
call npm install
if %errorlevel% neq 0 (
    echo Error: Failed to install dependencies.
    pause
    exit /b 1
)
echo Dependencies installed successfully.
echo.

echo [3/3] Building Application (npm run dist)...
call npm run dist
if %errorlevel% neq 0 (
    echo Error: Build failed.
    pause
    exit /b 1
)

echo.
echo ==========================================
echo   Build Complete Successfully!
echo   Installer is located in the 'dist' folder.
echo ==========================================
pause
