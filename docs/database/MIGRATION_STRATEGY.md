# NEXUS Migration Strategy

## Tooling

Use Supabase CLI migrations as the source of truth:

```text
supabase/migrations/YYYYMMDDHHMM_description.sql
supabase/seed.sql
```

The database should never be changed manually in production. Every structural change must be represented by a migration committed to GitHub.

## Environments

Recommended environments:

- Local: developer Supabase local stack.
- Preview: branch-based Vercel deploy connected to a staging Supabase project.
- Production: protected Supabase project and protected Vercel project.

## Migration Rules

- Create additive migrations by default.
- Avoid destructive changes in the same release as application changes.
- Backfill data before enforcing new `not null` constraints.
- Add indexes concurrently in production-sized databases when needed.
- Keep RLS enabled from the first migration.
- Treat policies as versioned database code.
- Seed only catalog data: permissions, system roles, default role-permission mappings.

## Deployment Flow

1. Create migration locally.
2. Apply to local database.
3. Run generated type update for TypeScript after schema changes.
4. Open pull request.
5. Apply to staging.
6. Validate RLS and seed catalog.
7. Deploy application.
8. Apply production migration through controlled release.

## Rollback Guidance

Prefer forward fixes over rollback for production database changes.

For risky changes:

- Add nullable columns first.
- Deploy app support.
- Backfill.
- Add constraints.
- Remove old columns in a later release.

## RLS Testing

Every module must include RLS verification cases:

- User from another company cannot read tenant data.
- Company member can read allowed company data.
- Project member can read allowed project data.
- User without permission cannot write.
- User with role-derived permission can write.
- Audit logs are visible only to authorized users.
