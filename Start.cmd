@echo off
setlocal
cd /d "%~dp0"
if exist ".venv\Scripts\python.exe" goto setup
py -3.14 -c "import sys; assert sys.version_info[:2]==(3,14)" >nul 2>&1
if not errorlevel 1 (
  py -3.14 -m venv .venv
  goto setup
)
for %%P in (python.exe "%USERPROFILE%\anaconda3\python.exe" "%USERPROFILE%\miniconda3\python.exe") do (
  "%%~P" -c "import sys; assert sys.version_info[:2]==(3,14)" >nul 2>&1
  if not errorlevel 1 (
    "%%~P" -m venv .venv
    goto setup
  )
)
echo Install Python 3.14 or run Start.cmd from a Python 3.14 Anaconda Prompt.
goto fail
:setup
".venv\Scripts\python.exe" -c "import sys; assert sys.version_info[:2]==(3,14)"
if errorlevel 1 (
  echo Check Python 3.14 and rename the old .venv folder before retrying.
  goto fail
)
fc /b requirements.txt .venv\installed.txt >nul 2>&1
if not errorlevel 1 goto run
".venv\Scripts\python.exe" -m pip install -r requirements.txt
if errorlevel 1 goto fail
copy /y requirements.txt .venv\installed.txt >nul
:run
echo Open http://127.0.0.1:8056/ when the server is ready.
".venv\Scripts\python.exe" app.py
if not errorlevel 1 exit /b 0
:fail
pause
exit /b 1
