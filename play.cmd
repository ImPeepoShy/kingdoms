@echo off
setlocal
cd /d "%~dp0"
if not exist ".tools\node-v26.15.1-win-x64\node.exe" (
  where node >nul 2>nul || (
    echo Node.js LTS is required. Install Node.js or restore the project's .tools folder.
    pause
    exit /b 1
  )
) else (
  set "PATH=%CD%\.tools\node-v26.15.1-win-x64;%PATH%"
)
if not exist "node_modules\.bin\vite.cmd" (
  echo Installing game dependencies...
  call npm.cmd ci --cache .npm-cache || (
    pause
    exit /b 1
  )
)
echo Open http://127.0.0.1:5173/ to play. Keep this window open.
call npm.cmd run dev
if errorlevel 1 pause
