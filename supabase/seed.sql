-- NEXUS initial seed
-- Run after 202606010001_initial_nexus_schema.sql.

insert into public.permissions (key, resource, action, description) values
('companies.read', 'companies', 'read', 'Read company information'),
('companies.update', 'companies', 'update', 'Update company information'),
('settings.manage', 'settings', 'manage', 'Manage company settings'),
('users.invite', 'users', 'invite', 'Invite users'),
('users.manage', 'users', 'manage', 'Manage memberships'),
('roles.manage', 'roles', 'manage', 'Manage roles and role permissions'),
('roles.assign', 'roles', 'assign', 'Assign roles to users'),
('projects.create', 'projects', 'create', 'Create projects'),
('projects.read', 'projects', 'read', 'Read projects'),
('projects.update', 'projects', 'update', 'Update projects'),
('projects.delete', 'projects', 'delete', 'Delete projects'),
('documents.create', 'documents', 'create', 'Create documents'),
('documents.read', 'documents', 'read', 'Read documents'),
('documents.update', 'documents', 'update', 'Update documents'),
('documents.approve', 'documents', 'approve', 'Approve documents'),
('documents.delete', 'documents', 'delete', 'Delete documents'),
('contracts.read', 'contracts', 'read', 'Read contracts'),
('contracts.manage', 'contracts', 'manage', 'Manage contracts'),
('schedule.read', 'schedule', 'read', 'Read schedule'),
('schedule.update', 'schedule', 'update', 'Update schedule'),
('costs.read', 'costs', 'read', 'Read costs'),
('costs.update', 'costs', 'update', 'Update costs'),
('progress.read', 'progress', 'read', 'Read progress reports'),
('progress.submit', 'progress', 'submit', 'Submit progress reports'),
('progress.approve', 'progress', 'approve', 'Approve progress reports'),
('progress.delete', 'progress', 'delete', 'Delete progress reports'),
('risks.read', 'risks', 'read', 'Read risks'),
('risks.manage', 'risks', 'manage', 'Manage risks'),
('changes.read', 'changes', 'read', 'Read change requests'),
('changes.create', 'changes', 'create', 'Create change requests'),
('changes.update', 'changes', 'update', 'Update change requests'),
('changes.approve', 'changes', 'approve', 'Approve change requests'),
('changes.delete', 'changes', 'delete', 'Delete change requests'),
('reports.read', 'reports', 'read', 'Read reports'),
('reports.export', 'reports', 'export', 'Export reports'),
('audit.read', 'audit', 'read', 'Read audit logs')
on conflict (key) do update set
  resource = excluded.resource,
  action = excluded.action,
  description = excluded.description;

insert into public.roles (name, key, scope, is_system_role, description) values
('Company Owner', 'company_owner', 'company', true, 'Full company administration'),
('Company Admin', 'company_admin', 'company', true, 'Company administration without ownership semantics'),
('Portfolio Manager', 'portfolio_manager', 'company', true, 'Cross-project portfolio visibility and control'),
('Company Viewer', 'company_viewer', 'company', true, 'Read-only company access'),
('Project Manager', 'project_manager', 'project', true, 'Full project management'),
('Project Controls Manager', 'project_controls_manager', 'project', true, 'Controls schedule, cost, progress, risks, and changes'),
('Planner', 'planner', 'project', true, 'Schedule planning and tracking'),
('Cost Controller', 'cost_controller', 'project', true, 'Cost control and forecasting'),
('Document Controller', 'document_controller', 'project', true, 'Document control and approvals'),
('Field Engineer', 'field_engineer', 'project', true, 'Progress reporting and field updates'),
('Contractor', 'contractor', 'project', true, 'Limited project contribution role'),
('Project Viewer', 'project_viewer', 'project', true, 'Read-only project access')
on conflict (company_id, key, scope) do update set
  name = excluded.name,
  description = excluded.description;

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.key in ('company_owner', 'company_admin')
  and p.key in (
    'companies.read', 'companies.update', 'settings.manage',
    'users.invite', 'users.manage', 'roles.manage', 'roles.assign',
    'projects.create', 'projects.read', 'projects.update', 'projects.delete',
    'documents.create', 'documents.read', 'documents.update', 'documents.approve', 'documents.delete',
    'contracts.read', 'contracts.manage',
    'schedule.read', 'schedule.update',
    'costs.read', 'costs.update',
    'progress.read', 'progress.submit', 'progress.approve', 'progress.delete',
    'risks.read', 'risks.manage',
    'changes.read', 'changes.create', 'changes.update', 'changes.approve', 'changes.delete',
    'reports.read', 'reports.export',
    'audit.read'
  )
on conflict do nothing;

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.key = 'portfolio_manager'
  and p.key in (
    'companies.read',
    'projects.read', 'projects.update',
    'documents.read',
    'contracts.read',
    'schedule.read',
    'costs.read',
    'progress.read',
    'risks.read',
    'changes.read',
    'reports.read', 'reports.export',
    'audit.read'
  )
on conflict do nothing;

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.key = 'company_viewer'
  and p.key in (
    'companies.read',
    'projects.read',
    'documents.read',
    'contracts.read',
    'schedule.read',
    'costs.read',
    'progress.read',
    'risks.read',
    'changes.read',
    'reports.read'
  )
on conflict do nothing;

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.key = 'project_manager'
  and p.key in (
    'projects.read', 'projects.update',
    'users.manage', 'roles.assign',
    'documents.create', 'documents.read', 'documents.update', 'documents.approve', 'documents.delete',
    'contracts.read', 'contracts.manage',
    'schedule.read', 'schedule.update',
    'costs.read', 'costs.update',
    'progress.read', 'progress.submit', 'progress.approve', 'progress.delete',
    'risks.read', 'risks.manage',
    'changes.read', 'changes.create', 'changes.update', 'changes.approve', 'changes.delete',
    'reports.read', 'reports.export',
    'audit.read'
  )
on conflict do nothing;

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.key = 'project_controls_manager'
  and p.key in (
    'projects.read', 'projects.update',
    'documents.read',
    'contracts.read',
    'schedule.read', 'schedule.update',
    'costs.read', 'costs.update',
    'progress.read', 'progress.submit', 'progress.approve',
    'risks.read', 'risks.manage',
    'changes.read', 'changes.create', 'changes.update',
    'reports.read', 'reports.export'
  )
on conflict do nothing;

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.key = 'planner'
  and p.key in ('projects.read', 'schedule.read', 'schedule.update', 'progress.read', 'reports.read')
on conflict do nothing;

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.key = 'cost_controller'
  and p.key in ('projects.read', 'contracts.read', 'costs.read', 'costs.update', 'changes.read', 'reports.read', 'reports.export')
on conflict do nothing;

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.key = 'document_controller'
  and p.key in ('projects.read', 'documents.create', 'documents.read', 'documents.update', 'documents.approve', 'documents.delete', 'reports.read')
on conflict do nothing;

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.key = 'field_engineer'
  and p.key in ('projects.read', 'documents.read', 'schedule.read', 'progress.read', 'progress.submit', 'risks.read', 'changes.read')
on conflict do nothing;

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.key = 'contractor'
  and p.key in ('projects.read', 'documents.read', 'schedule.read', 'progress.read', 'progress.submit', 'risks.read', 'changes.create')
on conflict do nothing;

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.key = 'project_viewer'
  and p.key in ('projects.read', 'documents.read', 'contracts.read', 'schedule.read', 'costs.read', 'progress.read', 'risks.read', 'changes.read', 'reports.read')
on conflict do nothing;
