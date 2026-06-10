# NEXUS Database ERD

NEXUS uses a shared-database multi-tenant model. Tenant isolation is enforced with `company_id`, `project_id`, foreign keys, constraints, indexes, and PostgreSQL Row Level Security.

## Core SaaS

```text
auth.users
  1
  |
  | 1:1
  v
profiles
  |
  | 1:N
  v
audit_logs

companies
  | 1:N
  +-- company_settings
  | 1:N
  +-- company_memberships N:1 profiles
  | 1:N
  +-- company_invitations
  | 1:N
  +-- roles
  |      | N:M
  |      v
  |    role_permissions N:1 permissions
  |
  | 1:N
  +-- user_company_roles N:1 roles
  |
  | 1:N
  v
projects
  | 1:N
  +-- project_memberships N:1 profiles
  | 1:N
  +-- user_project_roles N:1 roles
```

## Project Control Modules

```text
companies
  |
  v
projects
  | 1:N
  +-- documents
  |     | 1:N
  |     +-- document_versions
  |
  | 1:N
  +-- contracts
  |
  | 1:N
  +-- schedule_items
  |     | self-reference parent_id
  |     | N:M
  |     +-- schedule_dependencies
  |
  | 1:N
  +-- cost_items
  |
  | 1:N
  +-- progress_reports
  |     | 1:N
  |     +-- progress_report_items
  |
  | 1:N
  +-- risks
  |
  | 1:N
  +-- change_requests
```

## Tenant Boundaries

Every project-owned table includes both:

- `company_id`
- `project_id`

This deliberately denormalizes the tenant boundary so RLS can filter efficiently and foreign keys can validate that a row belongs to the same company as its project.

## Access Model

Access is split into two levels:

- Company access: `company_memberships`, `user_company_roles`
- Project access: `project_memberships`, `user_project_roles`

Permissions are assigned through:

```text
permissions -> role_permissions -> roles -> user_company_roles/user_project_roles
```

System roles have `company_id = null`.
Custom company roles have `company_id = companies.id`.

## Audit Model

`audit_logs` stores immutable records for inserts, updates, deletes, role changes, membership changes, and operational activity. Generic triggers record data changes. Application services can also insert explicit business events such as approvals, exports, invitations, and sign-ins.

## Storage Model

Supabase Storage uses a private bucket:

```text
project-documents
```

Object path convention:

```text
{company_id}/{project_id}/{document_id}/{version}/{filename}
```

Storage RLS reads `project_id` from the second path segment and applies the same document permissions used by `documents` and `document_versions`.
