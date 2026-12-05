@echo off
setlocal
node "%~dp0scripts\device-check.js"
if errorlevel 1 pause
