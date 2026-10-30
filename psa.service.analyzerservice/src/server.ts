/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import * as Hapi from '@hapi/hapi';
import {
  DatabaseNotification,
  isoDateStringReviverFn,
  ListeningDbClient,
  ParsedDatabasePayload,
  registerPlugins,
} from '@pia/lib-service-core';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { IClient } from 'pg-promise/typescript/pg-subset';
import { config } from './config';
import { db } from './db';
import { Questionnaire } from './models/questionnaire';
import { QuestionnaireInstance } from './models/questionnaireInstance';
import { messageQueueService } from './services/messageQueueService';
import { NotificationHandlers } from './services/notificationHandlers';
import { TaskScheduler } from './services/taskScheduler';

const packageJson = JSON.parse(
  readFileSync(path.join(__dirname, '../package.json'), 'utf-8')
) as { name: string; version: string };

export class Server {
  private static instance: Hapi.Server;

  private static listeningDbClient: ListeningDbClient<unknown>;

  public static async init(): Promise<void> {
    await messageQueueService.connect();

    this.instance = new Hapi.Server({
      host: config.public.host,
      port: config.public.port,
      app: {
        healthcheck: async (): Promise<boolean> => {
          await db.one('SELECT 1;');
          return messageQueueService.isConnected();
        },
      },
    });

    await registerPlugins(this.instance, {
      name: packageJson.name,
      version: packageJson.version,
    });

    await this.instance.start();
    this.instance.log(
      ['startup'],
      `Server running at ${this.instance.info.uri}`
    );

    TaskScheduler.init();

    this.listeningDbClient = new ListeningDbClient(db);
    this.listeningDbClient.on('connected', (client: IClient) => {
      this.registerDbNotifications(client).catch(console.error);
    });
    await this.listeningDbClient.connect();
  }

  public static async stop(): Promise<void> {
    TaskScheduler.stop();
    await this.listeningDbClient.disconnect();
    await this.instance.stop();
    this.instance.log(['startup'], `Server was stopped`);

    await messageQueueService.disconnect();
  }

  public static async terminate(): Promise<void> {
    await db.$pool.end();
  }

  private static async registerDbNotifications(client: IClient): Promise<void> {
    // eslint-disable-next-line @typescript-eslint/no-misused-promises
    client.on('notification', async function (msg: DatabaseNotification) {
      if (msg.name === 'notification') {
        try {
          const start = performance.now();

          const pl: ParsedDatabasePayload = JSON.parse(
            msg.payload,
            isoDateStringReviverFn
          ) as ParsedDatabasePayload;

          if (msg.channel === 'table_insert' && pl.table === 'questionnaires') {
            await NotificationHandlers.handleInsertedQuestionnaire(
              pl.row as Questionnaire
            );
          } else if (
            msg.channel === 'table_update' &&
            pl.table === 'questionnaires'
          ) {
            await NotificationHandlers.handleUpdatedQuestionnaire(
              pl.row_old as Questionnaire,
              pl.row_new as Questionnaire
            );
          } else if (
            msg.channel === 'table_update' &&
            pl.table === 'questionnaire_instances'
          ) {
            await NotificationHandlers.handleUpdatedInstance(
              pl.row_old as QuestionnaireInstance,
              pl.row_new as QuestionnaireInstance
            );
          } else {
            return;
          }
          console.log(
            "Processed '" +
              msg.channel +
              "' notification for table '" +
              pl.table +
              "'",
            '(took ' + Math.round(performance.now() - start).toString() + ' ms)'
          );
        } catch (err) {
          console.error(err);
        }
      }
    });
    await client.query('LISTEN table_update');
    await client.query('LISTEN table_insert');
  }
}
