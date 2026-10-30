/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import {
  createTransactionRunner,
  DbConnectionGetterFn,
  LockAnalyzer,
  RepositoryHelper,
  TransactionCallback,
  TransactionRunnerFn,
} from '@pia/lib-service-core';
import pgPromise, { IDatabase } from 'pg-promise';
import { config } from './config';

const pgp: pgPromise.IMain = pgPromise({ capSQL: true });

export const db: IDatabase<unknown> = pgp(config.database);
export const runTransaction: TransactionRunnerFn = createTransactionRunner(db);

/**
 * Logs informations for long running operations
 */
// Background:
// We have seen a lot of database locks from the personaldataservice (>800) on a production system.
// We assume that a tranaction that is calling external services could cause these locks.
export async function runMonitoredTransaction<T>(
  callback: TransactionCallback<T>,
  context: string
): Promise<T> {
  return await LockAnalyzer.run(async () => {
    return await runTransaction(callback);
  }, context);
}

export const getDbTransactionFromOptionsOrDbConnection: DbConnectionGetterFn =
  RepositoryHelper.createDbConnectionGetter(db);
