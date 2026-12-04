@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo ERROR: Chua cai Node.js. Hay cai Node.js 20 tro len roi chay lai.
  exit /b 1
)

if not exist .env (
  copy .env.example .env >nul
  echo Da tao .env tu .env.example. Hay mo .env va cap nhat tai khoan Horilla.
)

call npm install
if errorlevel 1 (
  echo ERROR: npm install that bai.
  exit /b 1
)

call npx playwright install chromium
if errorlevel 1 (
  echo ERROR: Cai dat Chromium that bai.
  exit /b 1
)

echo.
echo Cai dat xong. De kiem tra danh sach test, chay: npm run test:list
echo De chay tat ca test, chay: npm test
endlocal
