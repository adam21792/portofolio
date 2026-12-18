@echo off
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
  echo Run setup_windows.bat first.
  pause
  exit /b 1
)
echo TEST MODE. Use synthetic information only. Never collect real personal information.
set /p CONFIRM="Type TEST to continue: "
if not "%CONFIRM%"=="TEST" exit /b 1
set NDC_ENV=development
set NDC_ACCEPT_APPLICATIONS=0
set NDC_TEST_INTAKE=1
set NDC_TEST_NOTIFICATIONS=1
.venv\Scripts\python.exe manage.py migrate --check || (echo Database migrations required. Run setup_windows.bat first. & pause & exit /b 1)
.venv\Scripts\python.exe manage.py check || (pause & exit /b 1)
.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000
