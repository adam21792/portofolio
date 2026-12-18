@echo off
setlocal
set "PROJECT=%USERPROFILE%\Downloads\NDC_Django_Redesign_v0.3.2\NDC_Django_Redesign_v0.3.2"
if not exist "%PROJECT%\manage.py" set "PROJECT=%USERPROFILE%\Downloads\NDC_Django_Redesign_v0.3.2"
if not exist "%PROJECT%\manage.py" goto custom
goto confirm
:custom
set "PROJECT="
set /p "PROJECT=Type the full path of your existing NDC folder containing manage.py (without quotes): "
if not defined PROJECT goto failed
:confirm
echo NDC-21 safeguarding and readiness update v0.5.0
echo Target: "%PROJECT%"
echo Stop your running Django server with Ctrl+C before updating.
choice /C YN /M "Is this your working project and is the server stopped"
if errorlevel 2 exit /b 1
"%PROJECT%\.venv\Scripts\python.exe" "%~dp0apply_safeguarding.py" --project "%PROJECT%"
if errorlevel 1 goto failed
pause
exit /b 0
:failed
echo Update stopped. Do not delete or reinstall anything. Send the displayed error.
pause
exit /b 1
