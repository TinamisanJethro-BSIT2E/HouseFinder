import 'dotenv/config';
import { join } from 'node:path';
import { DataSource } from 'typeorm';
import { houseFinderEntities } from './entities';

function getRequiredEnvironmentVariable(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} must be set in the environment.`);
  }
  return value;
}

const port = Number(getRequiredEnvironmentVariable('DB_PORT'));
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('DB_PORT must be an integer between 1 and 65535.');
}

const AppDataSource = new DataSource({
  type: 'mysql',
  host: getRequiredEnvironmentVariable('DB_HOST'),
  port,
  username: getRequiredEnvironmentVariable('DB_USERNAME'),
  password: getRequiredEnvironmentVariable('DB_PASSWORD'),
  database: getRequiredEnvironmentVariable('DB_DATABASE'),
  entities: houseFinderEntities,
  migrations: [join(__dirname, 'migrations', '*{.ts,.js}')],
  synchronize: false,
});

export default AppDataSource;
