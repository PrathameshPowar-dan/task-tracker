import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const user = await prisma.user.upsert({
    where: { email: 'demo@example.com' },
    update: {},
    create: {
      name: 'Demo User',
      email: 'demo@example.com',
      passwordHash: await bcrypt.hash('Demo@1234', 12),
    },
  });

  if ((await prisma.task.count({ where: { userId: user.id } })) === 0) {
    await prisma.task.createMany({
      data: [
        { userId: user.id, title: 'Follow up with UI Designer', description: 'Send a Slack message to confirm wireframe delivery status.' },
        { userId: user.id, title: 'Review pull requests', description: 'Check open PRs and leave feedback.', status: 'IN_PROGRESS' },
        { userId: user.id, title: 'Write sprint notes', description: 'Summarize this sprint for the team.' },
      ],
    });
  }
  console.log('Seeded demo user: demo@example.com / Demo@1234');
}

main().finally(() => prisma.$disconnect());
