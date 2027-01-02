import { PrismaClient } from '@prisma/client';
import { hash } from 'argon2';

const prisma = new PrismaClient();

const E2E_PASSWORD = 'E2e.Test.Password123!';

const USERS: Array<{ email: string; role: string }> = [
  { email: 'admin@example.com', role: 'admin' },
  { email: 'viewer@example.com', role: 'viewer' },
  { email: 'regular@example.com', role: 'user' },
];

async function main(): Promise<void> {
  for (const { email, role } of USERS) {
    const passwordHash = await hash(E2E_PASSWORD);
    await prisma.user.upsert({
      where: { email },
      update: { role, passwordHash },
      create: { email, passwordHash, role },
    });
    // eslint-disable-next-line no-console
    console.log(`[e2e seed] ensured user ${email} (role=${role})`);
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (err: unknown) => {
    // eslint-disable-next-line no-console
    console.error('[e2e seed] failed:', err);
    await prisma.$disconnect();
    process.exit(1);
  });
