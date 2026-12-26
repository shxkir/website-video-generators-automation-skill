@echo off
where claude >nul 2>&1
if errorlevel 1 (
  echo Install Claude Code first from https://code.claude.com/docs/en/setup
  pause
  exit /b 1
)
call claude plugin install studio --marketplace shxkir/website-video-generators-automation-skill
if errorlevel 1 (
  pause
  exit /b 1
)
echo Restart Claude Code and try /studio:prompt-video or /studio:company-web
pause
