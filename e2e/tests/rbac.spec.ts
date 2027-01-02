import { test, expect } from '../fixtures/test-fixtures';
import { randomUUID } from 'node:crypto';

function uniqueName(prefix: string): string {
  return `${prefix}-${randomUUID().slice(0, 8)}`;
}

test.describe('RBAC flow (e2e)', () => {
  test('admin can CRUD roles and permissions', async ({ backend, adminToken, cleanup }) => {
    const auth = { Authorization: `Bearer ${adminToken}` };

    // Create a role.
    const roleName = uniqueName('e2e-role');
    const createRoleRes = await backend.post('/auth/rbac/roles', {
      headers: auth,
      data: { name: roleName, description: 'E2E role' },
    });
    expect(createRoleRes.status()).toBe(201);
    const roleBody = await createRoleRes.json();
    const roleId = roleBody.role.id;
    expect(roleBody.role.name).toBe(roleName);

    // List roles.
    const listRolesRes = await backend.get('/auth/rbac/roles', {
      headers: auth,
    });
    expect(listRolesRes.status()).toBe(200);
    const rolesBody = await listRolesRes.json();
    expect(Array.isArray(rolesBody.roles)).toBe(true);

    // Get a single role.
    const getRoleRes = await backend.get(`/auth/rbac/roles/${roleId}`, {
      headers: auth,
    });
    expect(getRoleRes.status()).toBe(200);
    expect((await getRoleRes.json()).role.id).toBe(roleId);

    // Update the role.
    const updateRoleRes = await backend.patch(`/auth/rbac/roles/${roleId}`, {
      headers: auth,
      data: { name: uniqueName('e2e-role-updated'), description: 'Updated' },
    });
    expect(updateRoleRes.status()).toBe(200);

    // Create a permission.
    const permKey = uniqueName('e2e:perm');
    const createPermRes = await backend.post('/auth/rbac/permissions', {
      headers: auth,
      data: { key: permKey, resource: 'e2e', action: 'read' },
    });
    expect(createPermRes.status()).toBe(201);
    const permBody = await createPermRes.json();
    const permId = permBody.permission.id;

    // List permissions.
    const listPermRes = await backend.get('/auth/rbac/permissions', {
      headers: auth,
    });
    expect(listPermRes.status()).toBe(200);

    // Cleanup: delete the permission and role we created.
    cleanup.push(async () => {
      await backend.delete(`/auth/rbac/permissions/${permId}`, { headers: auth });
    });
    cleanup.push(async () => {
      await backend.delete(`/auth/rbac/roles/${roleId}`, { headers: auth });
    });
  });

  test('viewer can read roles but cannot write', async ({ backend, viewerToken }) => {
    const auth = { Authorization: `Bearer ${viewerToken}` };

    // Read is allowed.
    const listRolesRes = await backend.get('/auth/rbac/roles', {
      headers: auth,
    });
    expect(listRolesRes.status()).toBe(200);

    // Write is forbidden.
    const createRoleRes = await backend.post('/auth/rbac/roles', {
      headers: auth,
      data: { name: uniqueName('e2e-role'), description: 'should fail' },
    });
    expect(createRoleRes.status()).toBe(403);
  });

  test('regular user is denied RBAC access', async ({ backend, regularToken }) => {
    const auth = { Authorization: `Bearer ${regularToken}` };

    const createRoleRes = await backend.post('/auth/rbac/roles', {
      headers: auth,
      data: { name: uniqueName('e2e-role'), description: 'should fail' },
    });
    expect(createRoleRes.status()).toBe(403);

    const listRolesRes = await backend.get('/auth/rbac/roles', {
      headers: auth,
    });
    expect(listRolesRes.status()).toBe(403);
  });
});
