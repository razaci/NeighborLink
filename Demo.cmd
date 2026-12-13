@echo off
cd /d "%~dp0"
if not exist public\zips.json call npm install
if not exist public\zips.json exit /b 1
node local.mjs --demo
pause

