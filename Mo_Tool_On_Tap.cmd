@echo off
setlocal
set "PATH=%SystemRoot%\System32;%SystemRoot%;%PATH%"
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Can cai Node.js 22 tro len. Xem README.md.
  pause
  exit /b 1
)
node -e "if(Number(process.versions.node.split('.')[0])<22)process.exit(1)"
if errorlevel 1 (
  echo Can cap nhat Node.js len phien ban 22 tro len.
  pause
  exit /b 1
)
if not exist "%~dp0pmg201-study\node_modules\sharp\package.json" (
  echo Hay chay Cai_Dat_Lan_Dau.cmd truoc khi mo tool.
  pause
  exit /b 1
)
node "%~dp0pmg201-study\start.cjs"
if errorlevel 1 pause
