#!/usr/bin/env -S bun
import type { Contract as Start } from '../../snapshots/7d3be91309a9c6b18570705126f4aa4318cef73513cb9edc4166eecfb529dbb7/contract';
import startContract from '../../snapshots/7d3be91309a9c6b18570705126f4aa4318cef73513cb9edc4166eecfb529dbb7/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/e2c5c8bbced3f222ae4d368ca93028c9e60cf323ede03a2d6cb39d247a14b746/contract';
import endContract from '../../snapshots/e2c5c8bbced3f222ae4d368ca93028c9e60cf323ede03a2d6cb39d247a14b746/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, primaryKey, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'NewsletterSubscription',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('email', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('subscribedAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'NewsletterSubscription',
        constraint: 'NewsletterSubscription_email_key',
        columns: ['email'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
