@echo off
setlocal
title Pivas Manager - Servidor Dev

echo ====================================================
echo        PIVAS CHOCOLATE MANAGER - DEV SERVER
echo ====================================================
echo.

set "PORT=5173"

echo [1/3] Verificando se a porta %PORT% ja esta em uso...
for /f "tokens=5" %%a in ('netstat -ano -p tcp ^| findstr /r /c:":%PORT% *LISTENING"') do (
    echo [!] Processo anterior encontrado - PID: %%a. Finalizando...
    taskkill /F /PID %%a >nul 2>&1
)

echo.
echo [2/3] Acessando pasta frontend e iniciando Vite...
cd /d "%~dp0frontend"

:: Inicia o servidor em uma nova janela
start "Pivas Manager - Vite Dev Server" cmd /k "npm run dev"

echo.
echo [3/3] Aguardando servidor subir e abrindo o navegador...
ping 127.0.0.1 -n 3 >nul
start http://localhost:%PORT%

echo.
echo ====================================================
echo   Servidor iniciado com sucesso em http://localhost:%PORT%
echo ====================================================
echo.
