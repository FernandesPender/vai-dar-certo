import { drizzle } from "drizzle-orm/neon-http";
import { neon } from "@neondatabase/serverless";
import * as schema from "./schema";

// Em produção na Vercel, DATABASE_URL é injetada automaticamente ao
// conectar um banco Postgres (Neon) pelo painel de Storage do projeto.
if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL não definida. Configure um banco Postgres (Neon) no painel da Vercel > Storage, ou defina a variável localmente em .env.local"
  );
}

const sql = neon(process.env.DATABASE_URL);
export const db = drizzle(sql, { schema });
