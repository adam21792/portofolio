@echo off
setlocal
set "PROJECT=%USERPROFILE%\Downloads\NDC_Django_Redesign_v0.3.2\NDC_Django_Redesign_v0.3.2"
echo NDC-17 institutional identity update v0.3.3
echo Target: "%PROJECT%"
echo Stop your running Django server with Ctrl+C before updating.
choice /C YN /M "Is this your working project and is the server stopped"
if errorlevel 2 exit /b 1
py -3.14 "%~dp0apply_identity.py" --project "%PROJECT%"
if errorlevel 1 (
    echo Update stopped. Please send the displayed error.
    pause
    exit /b 1
)
pause
