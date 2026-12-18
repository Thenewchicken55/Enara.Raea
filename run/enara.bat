@echo off
rem Enara - Windows launcher. Double-click this file, or run run\enara.bat from a terminal.
rem It finds raea, works out where raea keeps its own files from the copy it found, and plays the game.
setlocal
set "GAME=%~dp0..\projects\enara"
set "ENTRY=compositions\enara.tsx"

set "RAEA="
if exist "%USERPROFILE%\.raea\bin\raea.exe" set "RAEA=%USERPROFILE%\.raea\bin\raea.exe"
if not defined RAEA for %%R in (raea.exe) do set "RAEA=%%~$PATH:R"
if not defined RAEA if defined RAEA_BIN if exist "%RAEA_BIN%" set "RAEA=%RAEA_BIN%"
if not defined RAEA goto missing

rem raea's install is <prefix>\bin\raea.exe with <prefix>\share\raea and <prefix>\bin\raea_bundle.dll beside it.
for %%R in ("%RAEA%") do set "BINDIR=%%~dpR"
for %%R in ("%BINDIR%..") do set "PREFIX=%%~fR"
if exist "%PREFIX%\share\raea" set "RAEA_HOME=%PREFIX%\share\raea"
if exist "%PREFIX%\bin\raea_bundle.dll" set "RAEA_BUNDLE_LIB=%PREFIX%\bin\raea_bundle.dll"

cd /d "%GAME%" || goto nogame
"%RAEA%" play "%ENTRY%" --size 1280x720 %*
goto :eof

:missing
echo Enara needs raea, and none is installed here: in PowerShell run  irm https://raea.io/install.ps1 ^| iex  (or get the app from https://raea.io), then run this again.
pause
exit /b 1

:nogame
echo Enara: no game at "%GAME%" - keep this launcher in the run folder of the repository.
pause
exit /b 1
