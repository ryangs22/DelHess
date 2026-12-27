import { config } from "dotenv";
import { defineConfig } from "prisma/config";

config({ path: [".env.local", ".env"] });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Usa conexão direta (unpooled) nas migrations/CLI.
    // Fallback vazio evita falha em `prisma generate` sem DB (ex.: builds de preview na Vercel).
    url: process.env.DATABASE_URL_UNPOOLED ?? "",
  },
});