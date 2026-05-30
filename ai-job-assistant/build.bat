@echo off
cd /d "E:\下载\New project 4\ai-job-assistant"
set NEXT_PUBLIC_SUPABASE_URL=https://placeholder.supabase.co
set NEXT_PUBLIC_SUPABASE_ANON_KEY=placeholder
pnpm build 2>&1
echo BUILD_EXIT:%ERRORLEVEL%
