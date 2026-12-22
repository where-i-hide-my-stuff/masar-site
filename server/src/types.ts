import type { Pool } from "./db/pool.ts";
import type { Auth } from "./auth.ts";
import type { Config } from "./config.ts";
import type { Mailer } from "./lib/mailer.ts";
import type { Storage } from "./lib/storage.ts";

export interface Deps {
  pool: Pool;
  auth: Auth;
  config: Config;
  mailer: Mailer;
  storage: Storage;
  /** Run background work (emails) without blocking the response. Tests pass a collector. */
  defer: (p: Promise<unknown>) => void;
}

export type Env = { Variables: { userId: string } };
