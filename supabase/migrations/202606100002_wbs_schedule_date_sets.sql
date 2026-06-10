-- Add Primavera/MS Project schedule date sets to WBS activities.

alter table public.project_wbs_activities
  add column if not exists baseline_start date,
  add column if not exists baseline_finish date,
  add column if not exists early_start date,
  add column if not exists early_finish date,
  add column if not exists late_start date,
  add column if not exists late_finish date,
  add column if not exists forecast_start date,
  add column if not exists forecast_finish date;
