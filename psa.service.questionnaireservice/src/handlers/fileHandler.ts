/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { Lifecycle } from '@hapi/hapi';

import { FileInteractor } from '../interactors/fileInteractor';
import { UserFileResponse } from '../models/userFile';

export class FileHandler {
  /**
   * Get one image as base64 coded
   * @param request
   */
  public static getFileById: Lifecycle.Method = async (
    request
  ): Promise<UserFileResponse> => {
    const file = await FileInteractor.getFileById(
      request.params['id']!,
      request.auth.credentials
    );
    return {
      id: file.id,
      file: file.file,
      file_name: file.file_name,
    };
  };
}
