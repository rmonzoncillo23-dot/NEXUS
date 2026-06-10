-- NEXUS company onboarding RPC
-- Creates a company, company settings, membership, and Company Owner role assignment atomically.

create or replace function public.create_company_for_current_user(
  company_name text,
  company_legal_name text default null,
  company_tax_id text default null,
  company_industry text default null,
  company_country text default 'CL'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  current_user_id uuid := auth.uid();
  current_user_email text := auth.jwt()->>'email';
  new_company_id uuid;
  owner_role_id uuid;
begin
  if current_user_id is null then
    raise exception 'Authentication required';
  end if;

  if company_name is null or length(btrim(company_name)) = 0 then
    raise exception 'Company name is required';
  end if;

  insert into public.profiles (id, email)
  values (
    current_user_id,
    coalesce(nullif(current_user_email, ''), current_user_id::text || '@nexus.local')
  )
  on conflict (id) do update set
    email = excluded.email,
    updated_at = now();

  select id
  into owner_role_id
  from public.roles
  where company_id is null
    and key = 'company_owner'
    and scope = 'company'
    and is_system_role = true
  limit 1;

  if owner_role_id is null then
    raise exception 'System role company_owner not found';
  end if;

  insert into public.companies (
    name,
    legal_name,
    tax_id,
    industry,
    country,
    created_by
  )
  values (
    btrim(company_name),
    nullif(btrim(company_legal_name), ''),
    nullif(btrim(company_tax_id), ''),
    nullif(btrim(company_industry), ''),
    upper(coalesce(nullif(btrim(company_country), ''), 'CL')),
    current_user_id
  )
  returning id into new_company_id;

  insert into public.company_settings (company_id)
  values (new_company_id)
  on conflict (company_id) do nothing;

  insert into public.company_memberships (
    company_id,
    user_id,
    status,
    joined_at
  )
  values (
    new_company_id,
    current_user_id,
    'active',
    now()
  )
  on conflict (company_id, user_id) do update set
    status = 'active',
    joined_at = coalesce(public.company_memberships.joined_at, now()),
    updated_at = now();

  insert into public.user_company_roles (
    company_id,
    user_id,
    role_id,
    assigned_by
  )
  values (
    new_company_id,
    current_user_id,
    owner_role_id,
    current_user_id
  )
  on conflict (company_id, user_id, role_id) do nothing;

  return new_company_id;
end;
$$;

grant execute on function public.create_company_for_current_user(text, text, text, text, text) to authenticated;
