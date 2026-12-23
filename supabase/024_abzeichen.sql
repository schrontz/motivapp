-- Motivator – Abzeichen.
-- Abzeichen werden aus den vorhandenen Daten berechnet. Gespeichert wird nur, was schon gezeigt wurde –
-- damit „neu“ und die Feier funktionieren und Verdientes bleibt, auch wenn eine Gewohnheit gelöscht wird.
-- leer (null) = noch nie geöffnet → beim ersten Mal „Deine Sammlung ist schon da“.
-- Kann gefahrlos mehrfach ausgeführt werden.

alter table public.profiles add column if not exists badges_seen jsonb;
