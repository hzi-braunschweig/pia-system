/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { expect } from 'chai';
import util from 'util';

import { MessageQueueClient, MessageQueueTopic } from '@pia/lib-messagequeue';
import { config } from '../../src/config';
import { db } from '../../src/db';
import { Server } from '../../src/server';
import { cleanup, setup } from './messageQueueService.spec.data/setup.helper';

const delay = util.promisify(setTimeout);
const DELAY_TIME = 10;

describe('message queue service', function () {
  const mqc = new MessageQueueClient(config.servers.messageQueue);

  before(async function () {
    await setup();
    await Server.init();
    await mqc.connect(true);
  });

  after(async function () {
    await mqc.disconnect();
    await Server.stop();
    await cleanup();
  });

  it('should delete personal data on proband.deleted', async () => {
    // Arrange
    const producer = await mqc.createProducer(
      MessageQueueTopic.PROBAND_DELETED
    );

    // Act
    await producer.publish({
      pseudonym: 'qtest-proband1',
      deletionType: 'default',
      studyName: 'QTestStudy1',
    });

    let personalData = await db.manyOrNone(
      "SELECT * from personal_data WHERE pseudonym='qtest-proband1'"
    );
    while (personalData.length) {
      await delay(DELAY_TIME);
      personalData = await db.manyOrNone(
        "SELECT * from personal_data WHERE pseudonym='qtest-proband1'"
      );
    }
    const pendingDeletion = await db.manyOrNone(
      "SELECT * FROM pending_deletions WHERE proband_id='qtest-proband1'"
    );

    // Assert
    expect(personalData).to.have.length(0);
    expect(pendingDeletion).to.have.length(0);
  });
});
