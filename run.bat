@echo off
rem Yovlei Zohar platform - local run
rem Starts a small local web server and opens the app in your browser.
rem Needs Node.js (https://nodejs.org) or Python 3. Nothing else to install.
cd /d "%~dp0"
set PORT=5173

where node >nul 2>nul
if %errorlevel%==0 (
  echo Starting with Node.js ...
  start "" /b cmd /c "ping -n 3 127.0.0.1 >nul & start http://localhost:%PORT%/"
  node scripts\serve.js
  goto :end
)

where python >nul 2>nul
if %errorlevel%==0 (
  echo Starting with Python ...
  start "" /b cmd /c "ping -n 3 127.0.0.1 >nul & start http://localhost:%PORT%/"
  python -m http.server %PORT%
  goto :end
)

where py >nul 2>nul
if %errorlevel%==0 (
  echo Starting with Python launcher ...
  start "" /b cmd /c "ping -n 3 127.0.0.1 >nul & start http://localhost:%PORT%/"
  py -3 -m http.server %PORT%
  goto :end
)

echo.
echo Neither Node.js nor Python was found.
echo Install Node.js from https://nodejs.org and run this file again.
echo.
:end
pause
