import { loadEnvFile } from 'node:process';
import { buildApp } from './app';
import { loadConfig } from './config';

try {
  // Удобно для локального запуска: .env не обязателен, переменные окружения
  // хостинга имеют приоритет.
  loadEnvFile();
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
}

async function main(): Promise<void> {
  const config = loadConfig();
  const app = await buildApp(config, { logger: true });

  const shutdown = async (signal: string) => {
    app.log.info({ signal }, 'Остановка сервера');
    await app.close();
    process.exit(0);
  };

  process.once('SIGINT', () => void shutdown('SIGINT'));
  process.once('SIGTERM', () => void shutdown('SIGTERM'));

  try {
    await app.listen({ host: config.host, port: config.port });
  } catch (error) {
    app.log.error(error);
    process.exit(1);
  }
}

void main();
