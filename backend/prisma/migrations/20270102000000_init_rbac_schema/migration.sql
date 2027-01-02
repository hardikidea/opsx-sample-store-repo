-- Migration: 20270102000000_init_rbac_schema
-- Initial RBAC schema captured from prisma/schema.prisma.
-- Applied by `prisma migrate deploy`; applied migrations are tracked in
-- the `_prisma_migrations` table by the Prisma CLI.

create table `User` (
  `id` char(36) not null,
  `email` varchar(255) not null,
  `passwordHash` varchar(255) not null,
  `role` varchar(255) not null default 'user',
  `mfaEnrolled` tinyint(1) not null default 0,
  `createdAt` datetime(3) not null default current_timestamp(3),
  `updatedAt` datetime(3) not null default current_timestamp(3) on update current_timestamp(3),
  primary key (`id`)
) default character set utf8mb4;

create unique index `User_email_key` on `User`(`email`);

create table `Role` (
  `id` char(36) not null,
  `name` varchar(255) not null,
  `description` varchar(255),
  `createdAt` datetime(3) not null default current_timestamp(3),
  `updatedAt` datetime(3) not null default current_timestamp(3) on update current_timestamp(3),
  primary key (`id`)
) default character set utf8mb4;

create unique index `Role_name_key` on `Role`(`name`);

create table `Permission` (
  `id` char(36) not null,
  `key` varchar(255) not null,
  `resource` varchar(255) not null,
  `action` varchar(255) not null,
  `scope` varchar(255),
  `description` varchar(255),
  `createdAt` datetime(3) not null default current_timestamp(3),
  `updatedAt` datetime(3) not null default current_timestamp(3) on update current_timestamp(3),
  primary key (`id`)
) default character set utf8mb4;

create unique index `Permission_key_key` on `Permission`(`key`);

create table `RolePermission` (
  `roleId` char(36) not null,
  `permissionId` char(36) not null,
  primary key (`roleId`, `permissionId`),
  constraint `RolePermission_roleId_fkey` foreign key (`roleId`) references `Role`(`id`) on delete cascade,
  constraint `RolePermission_permissionId_fkey` foreign key (`permissionId`) references `Permission`(`id`) on delete cascade
) default character set utf8mb4;

create table `UserRole` (
  `userId` char(36) not null,
  `roleId` char(36) not null,
  primary key (`userId`, `roleId`),
  constraint `UserRole_userId_fkey` foreign key (`userId`) references `User`(`id`) on delete cascade,
  constraint `UserRole_roleId_fkey` foreign key (`roleId`) references `Role`(`id`) on delete cascade
) default character set utf8mb4;

create table `UserPermission` (
  `userId` char(36) not null,
  `permissionId` char(36) not null,
  primary key (`userId`, `permissionId`),
  constraint `UserPermission_userId_fkey` foreign key (`userId`) references `User`(`id`) on delete cascade,
  constraint `UserPermission_permissionId_fkey` foreign key (`permissionId`) references `Permission`(`id`) on delete cascade
) default character set utf8mb4;
