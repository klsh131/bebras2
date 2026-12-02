-- 在 Supabase SQL Editor 執行
create table if not exists public.bebras_students (
  student_id text primary key,
  student_name text not null,
  score integer not null,
  national_pr integer not null check (national_pr between 0 and 100),
  password_salt text not null,
  password_hash text not null
);

alter table public.bebras_students enable row level security;

-- 不建立 anon/authenticated 的 SELECT policy。
-- 前端只能呼叫 Edge Function；Service Role Key 僅存放在伺服器端。
