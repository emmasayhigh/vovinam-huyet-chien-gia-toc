@echo off
chcp 65001 >nul
title VOVINAM: HUYET CHIEN GIA TOC
cd /d "%~dp0"

echo ========================================================
echo    VOVINAM: HUYET CHIEN GIA TOC (LOCAL SERVER)
echo ========================================================
echo Dang kiem tra moi truong va khoi dong game...
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [CANH BAO] Khong tim thay Node.js trong PATH!
    echo Dang mo truc tiep index.html bang trinh duyet mac dinh...
    start "" "%~dp0index.html"
    pause
    exit /b
)

:: Giai phong cong 3000 neu dang co tien trinh node cu chiem dung
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3000 " ^| findstr "LISTENING"') do (
    if not "%%a"=="0" (
        echo Dang dong server cu tren cong 3000 ^(PID %%a^)...
        taskkill /PID %%a /F >nul 2>nul
    )
)

:: Mo trinh duyet sau 2 giay khi server da san sang
start "" cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:3000/"

echo Local server dang chay tai: http://localhost:3000/
echo Trinh duyet se tu dong mo sau giay lat.
echo.
echo [LUU Y] Dung tat cua so nay khi dang choi de giu ket noi server.
echo Khi muon tat game hoan toan, chi can dong cua so nay.
echo ========================================================
echo.

node server.js
if %errorlevel% neq 0 (
    echo.
    echo [LOI] Khong the khoi dong server.js ^(ma loi %errorlevel%^).
    pause
)
