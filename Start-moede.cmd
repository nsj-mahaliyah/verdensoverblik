@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Installer Node.js LTS fra nodejs.org og start igen. & pause & exit /b)
start "" /b cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:8787/?lokal"
node meeting.mjs
pause
