-- Seed data for local development (run after migrations)
-- Usage: supabase db seed or psql -f seed.sql

-- Create an admin user (replace UUID after creating via auth)
-- UPDATE public.profiles SET role = 'admin' WHERE id = '<user-uuid>';

-- Sample job data for testing
INSERT INTO public.jobs (user_id, title, company, city, salary, education, source, raw_text, keywords, status)
SELECT
  id,
  'AI 产品助理',
  '星河智能科技',
  '上海',
  '10k-15k',
  '本科',
  '公开招聘页',
  '负责 AIGC 产品需求分析、用户反馈整理和版本迭代',
  ARRAY['AI', '产品', '需求分析'],
  'not_applied'
FROM public.profiles
WHERE NOT EXISTS (SELECT 1 FROM public.jobs LIMIT 1)
LIMIT 1;
