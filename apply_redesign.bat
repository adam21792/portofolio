@echo off
setlocal
set "PROJECT=%USERPROFILE%\Downloads\NDC_Django_Stage6_v0.3.0\NDC_Django_Stage6_v0.3.0"
echo NDC Discovery redesign v0.3.2
echo Target: "%PROJECT%"
echo Stop the existing Django server before updating.
choice /C YN /M "Is this your existing project and is Django stopped"
if errorlevel 2 exit /b 1
py -3.14 "%~dp0apply_redesign.py" --project "%PROJECT%"
if errorlevel 1 (
  echo Update stopped. Share the displayed error for assistance.
  pause
  exit /b 1
)
pause
