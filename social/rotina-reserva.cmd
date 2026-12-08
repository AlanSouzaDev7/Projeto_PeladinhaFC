@echo off
rem Entre Linhas no Instagram - reserva do agendador do Windows.
rem Gera o pacote do dia so se o zip de hoje ainda nao estiver em "Area de Trabalho\Entre Linhas - Instagram".
rem O registro de cada execucao fica em "Entre Linhas - Instagram\registro.txt".
cd /d "%~dp0.."
if not exist "%USERPROFILE%\Desktop\Entre Linhas - Instagram" mkdir "%USERPROFILE%\Desktop\Entre Linhas - Instagram"
echo ==== %date% %time% ==== >> "%USERPROFILE%\Desktop\Entre Linhas - Instagram\registro.txt"
node --use-system-ca social\rotina.mjs --se-faltar >> "%USERPROFILE%\Desktop\Entre Linhas - Instagram\registro.txt" 2>&1
