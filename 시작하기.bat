@echo off
rem 윈도우: 더블클릭하면 필요한 부품을 설치하고 미리보기를 엽니다.
chcp 65001 >nul
cd /d "%~dp0"
where npm >nul 2>nul || (echo Node.js가 없습니다. https://nodejs.org 에서 설치한 뒤 다시 여세요. & pause & exit /b 1)
if not exist node_modules call npm ci
start "" cmd /c "timeout /t 6 >nul & start http://localhost:5225"
npm run dev
