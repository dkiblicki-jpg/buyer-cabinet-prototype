import path from 'node:path';
import { fileURLToPath } from 'node:url';

const moduleDir = path.dirname(fileURLToPath(import.meta.url));

/** Корень репозитория: работает и из server/src, и из собранного server/dist. */
export const ROOT_DIR = path.resolve(moduleDir, '..', '..');

export interface AppConfig {
  host: string;
  port: number;
  databasePath: string;
  sourceOrderPath: string;
  fontsDir: string;
  frontendDistDir: string;
  demoMode: boolean;
  serveFrontend: boolean;
  corsOrigin: string | string[];
}

function parsePort(value: string): number {
  const port = Number(value);
  if (!Number.isInteger(port) || port <= 0 || port > 65_535) {
    throw new Error(`Некорректный PORT: ${value}`);
  }
  return port;
}

function parseCorsOrigin(value: string): string | string[] {
  if (value === '*') return '*';
  const origins = value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  return origins.length === 0 ? '*' : origins;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const rawDatabasePath = env.DATABASE_PATH;
  const databasePath =
    rawDatabasePath === ':memory:'
      ? ':memory:'
      : rawDatabasePath
        ? path.resolve(rawDatabasePath)
        : path.join(ROOT_DIR, 'data', 'cabinet.sqlite');

  return {
    host: env.HOST ?? '0.0.0.0',
    port: parsePort(env.PORT ?? '8787'),
    databasePath,
    sourceOrderPath: env.SOURCE_ORDER_PATH
      ? path.resolve(env.SOURCE_ORDER_PATH)
      : path.join(ROOT_DIR, 'materials', 'order.json'),
    fontsDir: env.FONTS_DIR
      ? path.resolve(env.FONTS_DIR)
      : path.join(ROOT_DIR, 'scripts', 'fonts'),
    frontendDistDir: env.FRONTEND_DIST_DIR
      ? path.resolve(env.FRONTEND_DIST_DIR)
      : path.join(ROOT_DIR, 'dist'),
    demoMode: env.DEMO_MODE !== 'false',
    serveFrontend: env.SERVE_FRONTEND !== 'false',
    corsOrigin: parseCorsOrigin(env.CORS_ORIGIN ?? '*'),
  };
}
