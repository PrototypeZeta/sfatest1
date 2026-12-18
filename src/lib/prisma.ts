import fs from 'fs';
import path from 'path';
import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function resolveDatasourceUrl(): string {
  const envUrl = process.env.DATABASE_URL || 'file:./dev.db';

  // On Vercel serverless, filesystem outside /tmp is read-only.
  // Copy the pre-seeded SQLite DB into /tmp once per warm container.
  if (process.env.VERCEL && envUrl.startsWith('file:')) {
    const tmpDbPath = '/tmp/zeta-sfa.db';
    if (!fs.existsSync(tmpDbPath)) {
      const candidates = [
        path.join(process.cwd(), 'prisma', 'dev.db'),
        path.join(process.cwd(), 'dev.db'),
      ];
      for (const src of candidates) {
        if (fs.existsSync(src)) {
          fs.copyFileSync(src, tmpDbPath);
          break;
        }
      }
    }
    return `file:${tmpDbPath}`;
  }

  return envUrl;
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasources: {
      db: {
        url: resolveDatasourceUrl(),
      },
    },
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
