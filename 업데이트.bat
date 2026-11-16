@echo off
cd /d "%~dp0"
echo [1/2] Spreadsheet data is being prepared...
python convert_excel.py
if errorlevel 1 goto failed
echo.
echo [2/2] Youth policy API is being called...
node --env-file=YOUTH_API_key.env Fetch_data.js
if errorlevel 1 goto failed
echo.
echo Finished. Refresh main.html in your browser.
pause
exit /b 0
:failed
echo.
echo Update failed. Read the error above and share only the error text, never the API key.
pause
exit /b 1
