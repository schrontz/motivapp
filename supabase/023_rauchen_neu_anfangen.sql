-- Motivator – „Weniger rauchen“: neu anfangen.
-- Zählen dauert nicht mehr fest 7 Tage, sondern bis zum gewählten Tag (z. B. ab heute zählen, ab 1. Januar weniger werden).
-- Was im ersten Anlauf gespart wurde, bleibt erhalten (die Zahl wächst nur).
-- Kann gefahrlos mehrfach ausgeführt werden.

alter table public.reduce_settings add column if not exists watch_days integer;           -- leer = 7 Tage
alter table public.reduce_settings drop constraint if exists reduce_settings_watch_days_check;
alter table public.reduce_settings add constraint reduce_settings_watch_days_check check (watch_days is null or watch_days between 3 and 60);

alter table public.reduce_settings add column if not exists saved_before numeric not null default 0;  -- gesparte Zigaretten aus früheren Anläufen
