@echo off
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
  echo Run setup_windows.bat first.
  pause
  exit /b 1
)
set NDC_ENV=development
set NDC_ACCEPT_APPLICATIONS=0
set NDC_TEST_INTAKE=0
set NDC_TEST_NOTIFICATIONS=0
echo English: http://127.0.0.1:8000/en/
echo Arabic: http://127.0.0.1:8000/ar/
echo Admin: http://127.0.0.1:8000/staff/
.venv\Scripts\python.exe manage.py migrate --check || (echo Database migrations required. Run setup_windows.bat first. & pause & exit /b 1)
.venv\Scripts\python.exe manage.py check || (pause & exit /b 1)
.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000
