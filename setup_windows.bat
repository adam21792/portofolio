@echo off
cd /d "%~dp0"
set NDC_ENV=development
set NDC_ACCEPT_APPLICATIONS=0
set NDC_TEST_INTAKE=0
set NDC_TEST_NOTIFICATIONS=0
py -3.14 --version || (echo Install Python 3.14 first. & pause & exit /b 1)
py -3.14 -m venv .venv || exit /b 1
.venv\Scripts\python.exe -m pip install -r requirements.txt || exit /b 1
.venv\Scripts\python.exe manage.py migrate || exit /b 1
.venv\Scripts\python.exe manage.py setup_roles || exit /b 1
.venv\Scripts\python.exe manage.py seed_stage6_content || exit /b 1
.venv\Scripts\python.exe manage.py check || exit /b 1
echo Setup complete. Existing copied administrator credentials remain valid.
echo Only for a fresh database, run:
echo .venv\Scripts\python.exe manage.py createsuperuser
pause
