/*
 * SPDX-FileCopyrightText: 2023 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import Hapi from '@hapi/hapi';
import { plugin as i18nPlugin } from '@pia/lib-hapi-i18n-plugin';
import { registerAuthStrategies, registerPlugins } from '@pia/lib-service-core';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { config } from './config';
import { sequelize } from './db';
import { adminRoutes } from './routes/admin';
import { internalRoutes } from './routes/internal';
import { probandRoutes } from './routes/proband';
import { messageQueueService } from './services/messageQueueService';
import templatePipelineService from './services/pdfGeneratorService';

const packageJson = JSON.parse(
  readFileSync(path.join(__dirname, '../package.json'), 'utf-8')
) as { name: string; version: string };

export class Server {
  private static server: Hapi.Server;
  private static serverInternal: Hapi.Server;

  public static async init(): Promise<void> {
    this.server = Hapi.server({
      host: config.public.host,
      port: config.public.port,
      routes: {
        cors: { origin: ['*'] },
        timeout: {
          socket: false,
          server: false,
        },
      },
      app: {
        healthcheck: async () => {
          await sequelize.query('SELECT 1;');
          return messageQueueService.isConnected();
        },
      },
    });

    this.serverInternal = Hapi.server({
      host: config.internal.host,
      port: config.internal.port,
      routes: {
        cors: { origin: ['*'] },
        timeout: {
          socket: false,
          server: false,
        },
      },
    });

    await registerAuthStrategies(this.server, config.servers.authserver);
    await registerPlugins(this.server, {
      name: packageJson.name,
      version: packageJson.version,
      routes: [...adminRoutes, ...probandRoutes],
    });
    await registerPlugins(this.serverInternal, {
      name: packageJson.name,
      version: packageJson.version,
      routes: internalRoutes,
      isInternal: true,
    });

    await this.server.register({
      plugin: i18nPlugin,
      options: {
        defaultLocale: config.defaultLanguage,
        locales: ['en-US', 'de-DE', 'es-ES', 'fr-FR'],
        directory: __dirname + '/../resources/i18n',
        updateFiles: false,
      },
    });

    await messageQueueService.connect();
    await this.server.start();
    this.server.log(
      ['startup'],
      `this.Server running at ${this.server.info.uri}`
    );
    await this.serverInternal.start();
    this.serverInternal.log(
      ['startup'],
      `InternalServer running at ${this.serverInternal.info.uri}`
    );
  }
  public static async stop(): Promise<void> {
    await this.server.stop();
    this.server.log(['startup'], `Server was stopped`);
    await this.serverInternal.stop();
    this.serverInternal.log(['startup'], `Internal server was stopped`);
    await templatePipelineService.stop();
    await messageQueueService.disconnect();
  }
}
