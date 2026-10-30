/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

const random = require('../test.common/random');
const env = require('../test.common/env');

const setupQpia = {
  configure: function ({ registry }) {
    const config = {
      postgresContainer: 'pia-postgres-test.int',
      postgresImage: `${registry}/pia/psa.database:test.int`,
      postgresPath: '../psa.database',
      dbUser: 'user_' + random.createRandomString(16),
      dbPassword: random.createRandomString(16),
      dbName: random.createRandomString(16),
      dbPort: 15432,

      dbLogUser: 'log_' + random.createRandomString(16),
      dbLogPassword: random.createRandomString(16),
      dbLogName: random.createRandomString(16),

      dbEventHistoryUser: 'eventhistory_' + random.createRandomString(16),
      dbEventHistoryPassword: random.createRandomString(16),
      dbEventHistoryName: random.createRandomString(16),
    };

    // In beforeAll it is too late to set the process.env, so we need to do everything sync!
    config.env = env.read(process.env.DOTENV_CONFIG_PATH);

    // Set our qpia variables
    config.env.QPIA_HOST = 'localhost';
    config.env.QPIA_PORT = config.dbPort.toString();
    config.env.QPIA_USER = config.dbUser;
    config.env.QPIA_PASSWORD = config.dbPassword;
    config.env.QPIA_DB = config.dbName;

    config.env.DB_LOG_HOST = 'localhost';
    config.env.DB_LOG_PORT = config.dbPort.toString();
    config.env.DB_LOG_USER = config.dbLogUser;
    config.env.DB_LOG_PASSWORD = config.dbLogPassword;
    config.env.DB_LOG_DB = config.dbName;

    config.env.DB_EVENTHISTORY_HOST = 'localhost';
    config.env.DB_EVENTHISTORY_PORT = config.dbPort.toString();
    config.env.DB_EVENTHISTORY_USER = config.dbEventHistoryUser;
    config.env.DB_EVENTHISTORY_PASSWORD = config.dbEventHistoryPassword;
    config.env.DB_EVENTHISTORY_DB = config.dbName;

    env.update(config.env);

    return config;
  },
};

module.exports = setupQpia;
