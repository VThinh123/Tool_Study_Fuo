@echo off
setlocal
set "PATH=%SystemRoot%\System32;%SystemRoot%;%PATH%"
cd /d "%~dp0pmg201-study"
where node >nul 2>nul
if errorlevel 1 (
  echo Chua tim thay Node.js. Cai Node.js 22 tro len tu https://nodejs.org/en/download
  echo Sau khi cai xong, mo lai file nay. Xem them README.md.
  pause
  exit /b 1
)
node -e "if(Number(process.versions.node.split('.')[0])<22)process.exit(1)"
if errorlevel 1 (
  echo Can cap nhat Node.js len phien ban 22 tro len.
  pause
  exit /b 1
)
where npm.cmd >nul 2>nul
if errorlevel 1 (
  echo Khong tim thay npm. Hay cai lai Node.js kem npm.
  pause
  exit /b 1
)
echo Dang cai thu vien tu package-lock.json. Buoc nay can Internet.
call npm.cmd ci --no-audit --no-fund
if errorlevel 1 (
  echo Cai dat chua thanh cong. Kiem tra mang va doc ..\docs\HUONG_DAN_NGUOI_MOI.md.
  pause
  exit /b 1
)
echo Cai dat thanh cong. Dong cua so nay va mo Mo_Tool_On_Tap.cmd o thu muc ngoai.
pause
