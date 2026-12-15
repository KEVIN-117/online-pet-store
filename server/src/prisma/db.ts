import 'dotenv/config';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import type { Contract } from './contract.d.js';
import contractJson from './contract.json';

export const contract = contractFromJson<Contract>(contractJson);

export function createDb(url = process.env['DATABASE_URL']!) {
  return postgres({
    contract,
    url,
  });
}

export const db = createDb();
