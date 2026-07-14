import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const permissions = [
  { key: 'user.read', description: 'Read user accounts' },
  { key: 'user.list', description: 'List users' },
  { key: 'user.update_status', description: 'Suspend, ban, activate, or delete users' },
  { key: 'user.update_roles', description: 'Assign or remove user roles' },
  { key: 'audit.read', description: 'Read audit logs' },
  { key: 'lost_found.read', description: 'Read lost and found posts' },
  { key: 'lost_found.create', description: 'Create lost and found posts' },
  { key: 'lost_found.moderate', description: 'Moderate lost and found posts and claims' },
  { key: 'marketplace.read', description: 'Read marketplace listings' },
  { key: 'marketplace.create', description: 'Create marketplace listings' },
  { key: 'marketplace.moderate', description: 'Moderate marketplace listings' },
  { key: 'event.read', description: 'Read campus events' },
  { key: 'event.create', description: 'Create campus events' },
  { key: 'event.moderate', description: 'Moderate campus events' },
  { key: 'chat.read', description: 'Read chats the user participates in' },
  { key: 'chat.create', description: 'Create direct and group chats' },
  { key: 'chat.moderate', description: 'Moderate chats and participants' },
  { key: 'message.send', description: 'Send chat messages' },
  { key: 'message.moderate', description: 'Moderate chat messages' },
  { key: 'notification.read', description: 'Read own notifications' },
  { key: 'notification.manage', description: 'Manage notification delivery and preferences' },
  { key: 'report.create', description: 'Create moderation reports' },
  { key: 'report.read', description: 'Read moderation reports' },
  { key: 'report.resolve', description: 'Resolve moderation reports' },
  { key: 'search.read', description: 'Use global and scoped search' },
  { key: 'admin.access', description: 'Access administration endpoints' },
  { key: 'analytics.read', description: 'Read platform analytics' },
];

const roles = [
  {
    name: 'STUDENT',
    description: 'Default student role',
    permissionKeys: [
      'user.read',
      'lost_found.read',
      'lost_found.create',
      'marketplace.read',
      'marketplace.create',
      'event.read',
      'chat.read',
      'chat.create',
      'message.send',
      'notification.read',
      'notification.manage',
      'search.read',
      'report.create',
    ],
  },
  {
    name: 'CLUB_ADMIN',
    description: 'Club-level administrator',
    permissionKeys: [
      'user.read',
      'lost_found.read',
      'lost_found.create',
      'marketplace.read',
      'marketplace.create',
      'event.read',
      'event.create',
      'notification.read',
      'notification.manage',
      'search.read',
      'report.create',
    ],
  },
  {
    name: 'MODERATOR',
    description: 'Content and user moderation role',
    permissionKeys: [
      'user.read',
      'user.list',
      'user.update_status',
      'lost_found.moderate',
      'marketplace.moderate',
      'event.moderate',
      'chat.moderate',
      'message.moderate',
      'notification.manage',
      'search.read',
      'admin.access',
      'analytics.read',
      'report.read',
      'report.resolve',
    ],
  },
  {
    name: 'CAMPUS_ADMIN',
    description: 'Campus-level administrator',
    permissionKeys: [
      'user.read',
      'user.list',
      'user.update_status',
      'audit.read',
      'lost_found.moderate',
      'marketplace.moderate',
      'event.moderate',
      'chat.moderate',
      'message.moderate',
      'notification.manage',
      'search.read',
      'admin.access',
      'analytics.read',
      'report.read',
      'report.resolve',
    ],
  },
  {
    name: 'SUPER_ADMIN',
    description: 'Full platform administrator',
    permissionKeys: permissions.map((permission) => permission.key),
  },
];

async function main(): Promise<void> {
  for (const permission of permissions) {
    await prisma.permission.upsert({
      where: { key: permission.key },
      update: { description: permission.description },
      create: permission,
    });
  }

  for (const role of roles) {
    const roleRecord = await prisma.role.upsert({
      where: { name: role.name as any },
      update: { description: role.description },
      create: {
        name: role.name as any,
        description: role.description,
        isSystem: true,
      },
    });

    for (const permissionKey of role.permissionKeys) {
      const permission = await prisma.permission.findUniqueOrThrow({
        where: { key: permissionKey },
      });

      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: roleRecord.id,
            permissionId: permission.id,
          },
        },
        update: {},
        create: {
          roleId: roleRecord.id,
          permissionId: permission.id,
        },
      });
    }
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
