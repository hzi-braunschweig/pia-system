/*
 * SPDX-FileCopyrightText: 2023 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { ServerRoute } from '@hapi/hapi';
import Joi from 'joi';

import { ApiClientHandler } from '../../handlers/apiClientHandler';
import { API_PERMISSIONS, ApiPermission } from '@pia/lib-service-core';

const route: ServerRoute = {
  path: '/admin/clients',
  method: 'POST',
  handler: ApiClientHandler.postApiClient,
  options: {
    description: 'creates public api client',
    auth: {
      strategy: 'jwt-admin',
      scope: 'realm:SysAdmin',
    },
    tags: ['api'],
    validate: {
      payload: Joi.object({
        name: Joi.string().description('the name of the client').required(),
        studies: Joi.array()
          .items(Joi.string())
          .description('the studies the client is allowed to access')
          .required(),
        permissions: Joi.array()
          .items(Joi.string().valid(...API_PERMISSIONS))
          .description('the permissions granted to the client')
          .default([])
          .custom((value, helpers) => {
            const permissions = value as ApiPermission[];

            // MDAT Lab cannot be combined with any other permission
            if (permissions.includes('MDAT_LAB') && permissions.length > 1) {
              return helpers.error('permissions.mdatLabExclusive');
            }

            // IDAT and MDAT Export are mutually exclusive
            if (permissions.includes('IDAT') && permissions.includes('MDAT')) {
              return helpers.error('permissions.idatMdatConflict');
            }

            return value as ApiPermission[];
          })
          .messages({
            'permissions.mdatLabExclusive':
              'MDAT Lab cannot be combined with other permissions',
            'permissions.idatMdatConflict':
              'IDAT cannot be combined with MDAT scopes',
          }),
      }).required(),
    },
  },
};

export default route;
