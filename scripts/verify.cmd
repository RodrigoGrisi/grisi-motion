@echo off
setlocal
pushd "%~dp0.." || exit /b 1
set /p VERSION=<.nvmrc
set "LOCAL_NODE=%LOCALAPPDATA%\Author Software\nvm\installs\v%VERSION%\node.exe"
rem Some NVM installations store patch zero under major.minor.
if not exist "%LOCAL_NODE%" if "%VERSION:~-2%"==".0" set "LOCAL_NODE=%LOCALAPPDATA%\Author Software\nvm\installs\v%VERSION:~0,-2%\node.exe"
if not defined NODE_EXE if exist "%LOCAL_NODE%" set "NODE_EXE=%LOCAL_NODE%"
if not defined NODE_EXE set "NODE_EXE=node"
if not defined EFFECTCRAFT_CLI set "EFFECTCRAFT_CLI=%ProgramFiles%\ArtCraft\EffectCraft\effectcraft-cli.exe"
"%NODE_EXE%" --version || goto failed
"%NODE_EXE%" --test tests/core.test.js || goto failed
"%NODE_EXE%" scripts/build.js || goto failed
"%EFFECTCRAFT_CLI%" script dist/GrisiMotion.jsx --empty || goto failed
"%EFFECTCRAFT_CLI%" script dist/smoke.jsx --empty || goto failed
popd
exit /b 0
:failed
popd
exit /b 1
