/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { config } from './config';
import pgPromise from 'pg-promise';
import {
  createTransactionRunner,
  DbConnectionGetterFn,
  RepositoryHelper,
  TransactionRunnerFn,
} from '@pia/lib-service-core';
import util from 'util';
import 'reflect-metadata';
import {
  DataSource,
  DataSourceOptions,
  EntityManager,
  EntityTarget,
  ObjectLiteral,
  Repository,
} from 'typeorm';
import { SnakeNamingStrategyWithPlural } from './util/snakeNamingStrategyWithPlural';
import { PendingStudyChange } from './entities/pendingStudyChange';
import { Proband } from './entities/proband';
import { Study } from './entities/study';
import { PlannedProband } from './entities/plannedProband';
import { StudyAccess } from './entities/studyAccess';
import { StudyWelcomeMail } from './entities/studyWelcomeMail';
import { CreateStudyWelcomeMail1664954890203 } from './migrations/1664954890203-CreateStudyWelcomeMail';
import { AddProbandCreatedAtOrigin1666003459920 } from './migrations/1666003459920-AddProbandCreatedAtOrigin';
import { AlterProbandCreatedAtOriginDefaultValue1666089544308 } from './migrations/1666089544308-AlterProbandCreatedAtOriginDefaultValue';
import { AddPublicApiValueToProbandOrigin1697808103826 } from './migrations/1697808103826-AddPublicApiValueToProbandOrigin';
import { AddHasInformationPortalEnabled1781037754000 } from './migrations/1781037754000-AddHasInformationPortalEnabled';

const pgp: pgPromise.IMain = pgPromise({ capSQL: true });

export const db: pgPromise.IDatabase<unknown> = pgp(config.database);
export const runTransaction: TransactionRunnerFn = createTransactionRunner(db);
export const getDbTransactionFromOptionsOrDbConnection: DbConnectionGetterFn =
  RepositoryHelper.createDbConnectionGetter(db);

export const dataSourceOptions: DataSourceOptions = {
  type: 'postgres',
  host: config.database.host,
  port: config.database.port,
  username: config.database.user,
  password: config.database.password,
  database: config.database.database,
  entities: [
    Proband,
    Study,
    PlannedProband,
    StudyAccess,
    StudyWelcomeMail,
    PendingStudyChange,
  ],
  namingStrategy: new SnakeNamingStrategyWithPlural(),
  synchronize: false,
  migrationsRun: true,
  migrations: [
    CreateStudyWelcomeMail1664954890203,
    AddProbandCreatedAtOrigin1666003459920,
    AlterProbandCreatedAtOriginDefaultValue1666089544308,
    AddPublicApiValueToProbandOrigin1697808103826,
    AddHasInformationPortalEnabled1781037754000,
  ],
  logging: false,
};

export const dataSource = new DataSource(dataSourceOptions);

/**
 * Options accepted by TypeORM repository methods. Supplying `entityManager`
 * (the manager of a `dataSource.transaction(...)` callback) makes the method
 * run inside that transaction; omitting it runs against the default connection.
 */
export interface TypeOrmRepositoryOptions {
  entityManager?: EntityManager;
}

/**
 * Resolves the repository to use for the given entity: the transaction's
 * repository when an `entityManager` is supplied, otherwise the default
 * `dataSource` repository. Centralizes the "transaction or default connection"
 * branch so individual repository methods stay free of it.
 */
export function getRepositoryFromOptionsOrDataSource<
  Entity extends ObjectLiteral
>(
  target: EntityTarget<Entity>,
  options?: TypeOrmRepositoryOptions
): Repository<Entity> {
  return (options?.entityManager ?? dataSource.manager).getRepository(target);
}

export async function connectDatabase(
  retryCount = 24,
  delay = 1000
): Promise<void> {
  const sleep = util.promisify(setTimeout);
  const ignoredErrorCodes = new Set([
    'ECONNREFUSED',
    '57P03', // "Could not start the server: error: the database system is starting up"
  ]);

  if (retryCount <= 0) throw new Error('retryCount must be greater than 0');
  let lastError: unknown;
  for (let i = 0; i <= retryCount && !dataSource.isInitialized; i++) {
    if (i !== 0) {
      console.log(
        `Database is not yet available. Waiting for ${delay} ms before next retry.`
      );
      await sleep(delay);
    }
    try {
      await dataSource.initialize();
    } catch (e: unknown) {
      lastError = e;
      const errorCode = ((e ?? {}) as { code?: string }).code;
      if (!errorCode || !ignoredErrorCodes.has(errorCode)) {
        console.error(
          'Database connection failed with non-recoverable error',
          e
        );
        throw e;
      }
    }
  }
  if (!dataSource.isInitialized) {
    console.error('Could not reach database, last error was', lastError);
    throw new Error(`Could not reach database after ${retryCount} retries`);
  }
}
