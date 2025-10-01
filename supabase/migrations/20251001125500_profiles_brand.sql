-- Add brand field to profiles
alter table public.profiles add column if not exists brand text;


