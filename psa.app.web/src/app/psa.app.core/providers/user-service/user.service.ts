/*
 * SPDX-FileCopyrightText: 2022 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { ProfessionalAccount } from '../../models/professionalAccount';
import { Study } from '../../models/study';
import { AccessLevel, StudyAccess } from '../../models/studyAccess';
import {
  StudyWelcomeMailTemplateRequestDto,
  StudyWelcomeMailTemplateResponseDto,
} from '../../models/studyWelcomeMail';
import { StudyWelcomeText } from '../../models/studyWelcomeText';
import { ProfessionalRole } from '../../models/user';

export interface GetProfessionalAccountsFilters {
  studyName?: string;
  role?: ProfessionalRole;
  accessLevel?: AccessLevel;
  onlyMailAddresses?: boolean;
  filterSelf?: boolean;
}

@Injectable()
export class UserService {
  private readonly apiUrl = 'api/v1/user';

  constructor(private readonly http: HttpClient) {}

  public async getStudyAccesses(studyName: string): Promise<StudyAccess[]> {
    return await this.http
      .get<StudyAccess[]>(`${this.apiUrl}/studies/${studyName}/accesses`)
      .toPromise();
  }

  public async deleteUserFromStudy(
    username: string,
    studyName: string
  ): Promise<void> {
    return await this.http
      .delete<void>(`${this.apiUrl}/studies/${studyName}/accesses/${username}`)
      .toPromise();
  }

  public async postStudyAccess(studyAccess: StudyAccess): Promise<StudyAccess> {
    return await this.http
      .post<StudyAccess>(
        `${this.apiUrl}/studies/${studyAccess.studyName}/accesses`,
        studyAccess
      )
      .toPromise();
  }

  public async putStudyAccess(studyAccess: StudyAccess): Promise<StudyAccess> {
    return await this.http
      .put<StudyAccess>(
        `${this.apiUrl}/studies/${studyAccess.studyName}/accesses/${studyAccess.username}`,
        studyAccess
      )
      .toPromise();
  }

  public async getProfessionalAccounts(
    filter: GetProfessionalAccountsFilters
  ): Promise<ProfessionalAccount[]> {
    const params = new HttpParams({
      fromObject: { ...filter },
    });
    return await this.http
      .get<ProfessionalAccount[]>(`${this.apiUrl}/accounts`, { params })
      .toPromise();
  }

  async getStudies(): Promise<Study[]> {
    return this.getStudies$().toPromise();
  }

  getStudies$(): Observable<Study[]> {
    return this.http.get<Study[]>(`${this.apiUrl}/studies`);
  }

  async postStudy(postData: object): Promise<Study> {
    return this.http
      .post<Study>(`${this.apiUrl}/studies`, postData)
      .toPromise();
  }

  async putStudy(name: string, putData: object): Promise<Study> {
    return this.http
      .put<Study>(`${this.apiUrl}/studies/${name}`, putData)
      .toPromise();
  }

  async getStudy(name: string): Promise<Study> {
    return this.http.get<Study>(`${this.apiUrl}/studies/${name}`).toPromise();
  }

  async getStudyWelcomeText(studyName: string): Promise<StudyWelcomeText> {
    return this.http
      .get<StudyWelcomeText>(`${this.apiUrl}/studies/${studyName}/welcome-text`)
      .toPromise();
  }

  async putStudyWelcomeText(
    studyName: string,
    welcomeText: string
  ): Promise<StudyWelcomeText> {
    return this.http
      .put<StudyWelcomeText>(
        `${this.apiUrl}/studies/${studyName}/welcome-text`,
        {
          welcome_text: welcomeText,
        }
      )
      .toPromise();
  }

  async getStudyWelcomeMail(
    studyName: string
  ): Promise<StudyWelcomeMailTemplateResponseDto> {
    return this.http
      .get<StudyWelcomeMailTemplateResponseDto>(
        `${this.apiUrl}/studies/${studyName}/welcome-mail`
      )
      .toPromise();
  }

  async putStudyWelcomeMail(
    studyName: string,
    welcomeMail: StudyWelcomeMailTemplateRequestDto
  ): Promise<StudyWelcomeMailTemplateResponseDto> {
    return this.http
      .put<StudyWelcomeMailTemplateResponseDto>(
        `${this.apiUrl}/studies/${studyName}/welcome-mail`,
        welcomeMail
      )
      .toPromise();
  }
}
