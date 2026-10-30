/*
 * SPDX-FileCopyrightText: 2022 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import Hapi from '@hapi/hapi';

import {
  registerAuthStrategies,
  registerPlugins,
  Server,
} from '@pia/lib-service-core';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { adminAuthClient } from './clients/authServerClient';
import { config } from './config';
import { adminRoutes } from './routes/admin';

const packageJson = JSON.parse(
  readFileSync(path.join(__dirname, '../package.json'), 'utf-8')
) as { name: string; version: string };

export class PublicApiServer implements Server {
  private readonly instance: Hapi.Server;

  public constructor() {
    this.instance = Hapi.server({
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
        healthcheck: async () => Promise.resolve(adminAuthClient.isConnected()),
      },
    });
  }

  public async init(): Promise<void> {
    await registerAuthStrategies(this.instance, config.servers.authserver);
    await registerPlugins(this.instance, {
      name: packageJson.name,
      version: packageJson.version,
      routes: adminRoutes,
    });

    await this.instance.start();

    this.instance.log(
      ['startup'],
      `Server running at ${this.instance.info.uri}`
    );

    return Promise.resolve();
  }

  public async stop(): Promise<void> {
    await this.instance.stop();
    this.instance.log(['startup'], `Server was stopped`);
  }

  public async terminate(): Promise<void> {
    return Promise.resolve();
  }
}
