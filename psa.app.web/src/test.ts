/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

// This file is required by karma.conf.js and loads recursively all the .spec and framework files

import { Direction, Directionality } from '@angular/cdk/bidi';
import { EventEmitter } from '@angular/core';
import { getTestBed } from '@angular/core/testing';
import {
  BrowserDynamicTestingModule,
  platformBrowserDynamicTesting,
} from '@angular/platform-browser-dynamic/testing';
import { MockInstance, ngMocks } from 'ng-mocks';

Error.stackTraceLimit = 0;
Zone.assertZonePatched = function (): void {};

// @see https://ng-mocks.sudo.eu/extra/auto-spy
ngMocks.autoSpy('jasmine');

// Ensure Angular Material gets a Directionality with a change observable in tests
ngMocks.defaultMock([Directionality], () => {
  const change = new EventEmitter<Direction>();
  const value: Direction = 'ltr';
  return { value, change };
});

// auto restore MockInstances
jasmine.getEnv().addReporter({
  specDone: MockInstance.restore,
  specStarted: MockInstance.remember,
  suiteDone: MockInstance.restore,
  suiteStarted: MockInstance.remember,
});

beforeAll(() => {
  window.onbeforeunload = (): string => '###FULL-PAGE-RELOAD###';
});

// First, initialize the Angular testing environment.
getTestBed().initTestEnvironment(
  BrowserDynamicTestingModule,
  platformBrowserDynamicTesting()
);
