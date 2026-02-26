import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL;

// db is null when no DATABASE_URL is configured (local dev without DB)
export const db = connectionString
  ? drizzle(postgres(connectionString, { prepare: false }), { schema })
  : null;
