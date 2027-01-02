import { Request, Response } from "express";
import { RoleService } from "../services/role.service.js";
import { PermissionService } from "../services/permission.service.js";
import { UserRoleService } from "../services/user-role.service.js";
import { UserPermissionService } from "../services/user-permission.service.js";
import { AuditEmitter, createAuditEmitter } from "../../audit/audit-emitter.js";

export class RbacController {
  private readonly roleService: RoleService;
  private readonly permissionService: PermissionService;
  private readonly userRoleService: UserRoleService;
  private readonly userPermissionService: UserPermissionService;
  private readonly _audit: AuditEmitter;

  constructor(
    roleService: RoleService,
    permissionService: PermissionService,
    userRoleService: UserRoleService,
    userPermissionService: UserPermissionService,
    auditEmitter: AuditEmitter = createAuditEmitter()
  ) {
    this.roleService = roleService;
    this.permissionService = permissionService;
    this.userRoleService = userRoleService;
    this.userPermissionService = userPermissionService;
    this._audit = auditEmitter;
  }

  private _actorId(req: Request): string | null {
    return (req as unknown as { user?: { sub: string | null } }).user?.sub ?? null;
  }

  private _auditEvent(
    event: string,
    action: string,
    resource: string,
    outcome: "success" | "failure",
    req: Request,
    resourceId: string | null = null,
    metadata: Record<string, unknown> = {}
  ): void {
    this._audit.emit({
      event,
      actorId: this._actorId(req),
      actorEmail: null,
      action,
      resource,
      resourceId,
      outcome,
      metadata,
      timestamp: new Date().toISOString(),
    });
  }

  createRole = async (req: Request, res: Response): Promise<void> => {
    const { name, description } = req.body as {
      name: string;
      description?: string;
    };
    if (!name) {
      res.status(400).json({ error: "name is required" });
      return;
    }
    try {
      const role = await this.roleService.createRole(name, description);
      this._auditEvent("rbac.role.create", "createRole", "role", "success", req, role.id);
      res.status(201).json({ role });
    } catch (err: unknown) {
      if (err instanceof Error && err.message === "role already exists") {
        this._auditEvent("rbac.role.create", "createRole", "role", "failure", req, null, {
          reason: "role already exists",
        });
        res.status(409).json({ error: "role already exists" });
        return;
      }
      res.status(500).json({ error: "failed to create role" });
    }
  };

  listRoles = async (_req: Request, res: Response): Promise<void> => {
    try {
      const roles = await this.roleService.listRoles();
      res.status(200).json({ roles });
    } catch {
      res.status(500).json({ error: "failed to list roles" });
    }
  };

  getRole = async (req: Request, res: Response): Promise<void> => {
    try {
      const role = await this.roleService.findRoleById(req.params.id as string);
      if (!role) {
        res.status(404).json({ error: "role not found" });
        return;
      }
      res.status(200).json({ role });
    } catch {
      res.status(500).json({ error: "failed to get role" });
    }
  };

  updateRole = async (req: Request, res: Response): Promise<void> => {
    const { name, description } = req.body as {
      name?: string;
      description?: string;
    };
    try {
      const role = await this.roleService.updateRole(req.params.id as string, {
        name,
        description,
      });
      this._auditEvent(
        "rbac.role.update",
        "updateRole",
        "role",
        "success",
        req,
        req.params.id as string,
      );
      res.status(200).json({ role });
    } catch (err: unknown) {
      if (err instanceof Error) {
        if (err.message === "role not found") {
          this._auditEvent(
            "rbac.role.update",
            "updateRole",
            "role",
            "failure",
            req,
            req.params.id as string,
            { reason: "role not found" },
          );
          res.status(404).json({ error: "role not found" });
          return;
        }
        if (err.message === "role already exists") {
          this._auditEvent(
            "rbac.role.update",
            "updateRole",
            "role",
            "failure",
            req,
            req.params.id as string,
            { reason: "role already exists" },
          );
          res.status(409).json({ error: "role already exists" });
          return;
        }
      }
      res.status(500).json({ error: "failed to update role" });
    }
  };

  deleteRole = async (req: Request, res: Response): Promise<void> => {
    try {
      await this.roleService.deleteRole(req.params.id as string);
      this._auditEvent(
        "rbac.role.delete",
        "deleteRole",
        "role",
        "success",
        req,
        req.params.id as string
      );
      res.status(200).json({ ok: true });
    } catch (err: unknown) {
      if (err instanceof Error && err.message === "role not found") {
        this._auditEvent(
          "rbac.role.delete",
          "deleteRole",
          "role",
          "failure",
          req,
          req.params.id as string,
          { reason: "role not found" }
        );
        res.status(404).json({ error: "role not found" });
        return;
      }
      res.status(500).json({ error: "failed to delete role" });
    }
  };

  createPermission = async (req: Request, res: Response): Promise<void> => {
    const { key, resource, action, scope, description } = req.body as {
      key: string;
      resource: string;
      action: string;
      scope?: string;
      description?: string;
    };
    if (!key || !resource || !action) {
      res.status(400).json({ error: "key, resource, and action are required" });
      return;
    }
    try {
      const permission = await this.permissionService.createPermission(
        key,
        resource,
        action,
        scope,
        description
      );
      this._auditEvent(
        "rbac.permission.create",
        "createPermission",
        "permission",
        "success",
        req,
        permission.id
      );
      res.status(201).json({ permission });
    } catch (err: unknown) {
      if (err instanceof Error && err.message === "permission already exists") {
        this._auditEvent(
          "rbac.permission.create",
          "createPermission",
          "permission",
          "failure",
          req,
          null,
          { reason: "permission already exists" }
        );
        res.status(409).json({ error: "permission already exists" });
        return;
      }
      res.status(500).json({ error: "failed to create permission" });
    }
  };

  listPermissions = async (_req: Request, res: Response): Promise<void> => {
    try {
      const permissions = await this.permissionService.listPermissions();
      res.status(200).json({ permissions });
    } catch {
      res.status(500).json({ error: "failed to list permissions" });
    }
  };

  assignRoleToUser = async (req: Request, res: Response): Promise<void> => {
    const { userId } = req.params as { userId: string };
    const { roleId } = req.body as { roleId: string };
    if (!roleId) {
      res.status(400).json({ error: "roleId is required" });
      return;
    }
    try {
      await this.userRoleService.assignRole(userId, roleId);
      const roles = await this.userRoleService.getUserRoles(userId);
      this._auditEvent("rbac.user-role.grant", "assignRoleToUser", "user-role", "success", req, userId);
      res.status(200).json({ roles });
    } catch (err: unknown) {
      if (err instanceof Error && err.message === "role not found") {
        this._auditEvent(
          "rbac.user-role.grant",
          "assignRoleToUser",
          "user-role",
          "failure",
          req,
          userId,
          { reason: "role not found" }
        );
        res.status(404).json({ error: "role not found" });
        return;
      }
      res.status(500).json({ error: "failed to assign role" });
    }
  };

  revokeRoleFromUser = async (req: Request, res: Response): Promise<void> => {
    const { userId, roleId } = req.params as { userId: string; roleId: string };
    try {
      await this.userRoleService.revokeRole(userId, roleId);
      this._auditEvent("rbac.user-role.revoke", "revokeRoleFromUser", "user-role", "success", req, userId);
      res.status(200).json({ ok: true });
    } catch (err: unknown) {
      if (err instanceof Error && err.message === "role not found") {
        this._auditEvent(
          "rbac.user-role.revoke",
          "revokeRoleFromUser",
          "user-role",
          "failure",
          req,
          userId,
          { reason: "role not found" }
        );
        res.status(404).json({ error: "role not found" });
        return;
      }
      res.status(500).json({ error: "failed to revoke role" });
    }
  };

  getUserRoles = async (req: Request, res: Response): Promise<void> => {
    const { userId } = req.params as { userId: string };
    try {
      const roles = await this.userRoleService.getUserRoles(userId);
      res.status(200).json({ roles });
    } catch {
      res.status(500).json({ error: "failed to get user roles" });
    }
  };

  grantPermissionToUser = async (req: Request, res: Response): Promise<void> => {
    const { userId } = req.params as { userId: string };
    const { permissionId } = req.body as { permissionId: string };
    if (!permissionId) {
      res.status(400).json({ error: "permissionId is required" });
      return;
    }
    try {
      await this.userPermissionService.grantPermission(userId, permissionId);
      const permissions = await this.userPermissionService.getUserPermissions(
        userId
      );
      this._auditEvent(
        "rbac.user-permission.grant",
        "grantPermissionToUser",
        "user-permission",
        "success",
        req,
        userId
      );
      res.status(200).json({ permissions });
    } catch (err: unknown) {
      if (err instanceof Error && err.message === "permission not found") {
        this._auditEvent(
          "rbac.user-permission.grant",
          "grantPermissionToUser",
          "user-permission",
          "failure",
          req,
          userId,
          { reason: "permission not found" }
        );
        res.status(404).json({ error: "permission not found" });
        return;
      }
      res.status(500).json({ error: "failed to grant permission" });
    }
  };

  revokePermissionFromUser = async (
    req: Request,
    res: Response
  ): Promise<void> => {
    const { userId, permissionId } = req.params as {
      userId: string;
      permissionId: string;
    };
    try {
      await this.userPermissionService.revokePermission(userId, permissionId);
      this._auditEvent(
        "rbac.user-permission.revoke",
        "revokePermissionFromUser",
        "user-permission",
        "success",
        req,
        userId
      );
      res.status(200).json({ ok: true });
    } catch (err: unknown) {
      if (err instanceof Error && err.message === "permission not found") {
        this._auditEvent(
          "rbac.user-permission.revoke",
          "revokePermissionFromUser",
          "user-permission",
          "failure",
          req,
          userId,
          { reason: "permission not found" }
        );
        res.status(404).json({ error: "permission not found" });
        return;
      }
      res.status(500).json({ error: "failed to revoke permission" });
    }
  };

  getUserPermissions = async (req: Request, res: Response): Promise<void> => {
    const { userId } = req.params as { userId: string };
    try {
      const permissions = await this.userPermissionService.getUserPermissions(
        userId
      );
      res.status(200).json({ permissions });
    } catch {
      res.status(500).json({ error: "failed to get user permissions" });
    }
  };
}
