import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    // `prisma generate` runs at build time, before a database exists, so it must not require the URL.
    // `prisma migrate` needs the real one: on Railway it comes from the PostgreSQL service.
    url: process.env.DATABASE_URL ?? 'postgresql://build:build@localhost:5432/build',
  },
});
