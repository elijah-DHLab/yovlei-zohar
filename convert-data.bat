@echo off
rem Converts the single big JSON (data\shemot.synoptic.json) into the split format
rem (data\index.json + data\units\*.json) that is small enough for Git / GitHub Pages.
rem Run this after every new import from the Word files.
cd /d "%~dp0"

where node >nul 2>nul
if not %errorlevel%==0 (
  echo Node.js is required. Install it from https://nodejs.org
  pause
  exit /b 1
)

if not exist "data\shemot.synoptic.json" (
  echo data\shemot.synoptic.json was not found.
  echo Put the big JSON file there first, or run the Word import ^(see README^).
  pause
  exit /b 1
)

node scripts\export-split.js --input data\shemot.synoptic.json --output data
echo.
echo Done. Upload to Git: data\index.json and the data\units folder.
pause
