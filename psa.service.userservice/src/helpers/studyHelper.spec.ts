/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { expect } from 'chai';
import sinon from 'sinon';
import { config } from '../config';

const sandbox = sinon.createSandbox();

import { StudyInvalidPsyeudonymPrefixError } from '../errors';
import { assertValidPseudonymPrefix } from './studyHelper';

describe('StudyHelper', function () {
  before(() => {
    sandbox.stub(config, 'probandAppUrl').value('https://pia-app/');
  });
  after(() => {
    sandbox.restore();
  });

  it('should not throw if prefix exists', function () {
    expect(() => assertValidPseudonymPrefix('LOCAL')).not.to.throw();
  });

  it('should throw StudyInvalidPsyeudonymPrefixError if prefix does not exist', function () {
    expect(() => assertValidPseudonymPrefix('nothing')).to.throw(
      StudyInvalidPsyeudonymPrefixError
    );
  });

  it('should not throw if prefix has trailing dashes', function () {
    expect(() => assertValidPseudonymPrefix('LOCAL-')).not.to.throw();
  });

  it('should not throw if prefix is DEV and it is a development system', () => {
    sandbox.stub(config, 'probandAppUrl').value('https://some-odd-url');
    sandbox.stub(config, 'isDevelopmentSystem').value(true);
    expect(() => assertValidPseudonymPrefix('DEV')).not.to.throw();
  });
});
