// @ts-nocheck
/* tslint:disable */
/* eslint-disable */
// WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
import type { TsoaRoute } from '@tsoa/runtime';
import { fetchMiddlewares, HapiTemplateService } from '@tsoa/runtime';
// WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
import { QuestionnaireInstanceController } from './controllers/public/questionnaireInstanceController';
// WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
import { QuestionnaireController } from './controllers/public/questionnaireController';
import { hapiAuthentication } from './auth';
// @ts-ignore - no great way to install types from subpackage
import { boomify, isBoom, type Payload } from '@hapi/boom';
import type { Request, ResponseToolkit, RouteOptionsPreAllOptions } from '@hapi/hapi';

// WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa

const models: TsoaRoute.Models = {
    "QuestionnaireInstanceStatus": {
        "dataType": "refAlias",
        "type": {"dataType":"union","subSchemas":[{"dataType":"enum","enums":["inactive"]},{"dataType":"enum","enums":["active"]},{"dataType":"enum","enums":["in_progress"]},{"dataType":"enum","enums":["released"]},{"dataType":"enum","enums":["released_once"]},{"dataType":"enum","enums":["released_twice"]},{"dataType":"enum","enums":["expired"]},{"dataType":"enum","enums":["deleted"]}],"validators":{}},
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "Pick_QuestionnaireInstance.Exclude_keyofQuestionnaireInstance.questionnaire-or-answers-or-studyId-or-origin__": {
        "dataType": "refAlias",
        "type": {"dataType":"nestedObjectLiteral","nestedProperties":{"id":{"dataType":"integer","required":true},"questionnaireName":{"dataType":"string","required":true},"sortOrder":{"dataType":"integer","required":true},"pseudonym":{"dataType":"string","required":true},"dateOfIssue":{"dataType":"datetime","required":true},"dateOfReleaseV1":{"dataType":"datetime","required":true},"dateOfReleaseV2":{"dataType":"datetime","required":true},"cycle":{"dataType":"integer","required":true},"status":{"ref":"QuestionnaireInstanceStatus","required":true},"notificationsScheduled":{"dataType":"boolean","required":true},"progress":{"dataType":"integer","required":true},"releaseVersion":{"dataType":"integer","required":true}},"validators":{}},
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "Omit_QuestionnaireInstance.questionnaire-or-answers-or-studyId-or-origin_": {
        "dataType": "refAlias",
        "type": {"ref":"Pick_QuestionnaireInstance.Exclude_keyofQuestionnaireInstance.questionnaire-or-answers-or-studyId-or-origin__","validators":{}},
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "StudyName": {
        "dataType": "refAlias",
        "type": {"dataType":"string","validators":{}},
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "CustomName": {
        "dataType": "refAlias",
        "type": {"dataType":"string","validators":{"pattern":{"value":"^[a-zA-Z0-9-_]+$"}}},
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "GetQuestionnaireInstanceResponseDto": {
        "dataType": "refAlias",
        "type": {"dataType":"intersection","subSchemas":[{"ref":"Omit_QuestionnaireInstance.questionnaire-or-answers-or-studyId-or-origin_"},{"dataType":"nestedObjectLiteral","nestedProperties":{"questionnaireCustomName":{"dataType":"union","subSchemas":[{"ref":"CustomName"},{"dataType":"enum","enums":[null]}],"required":true},"questionnaireVersion":{"dataType":"integer","required":true},"questionnaireId":{"dataType":"integer","required":true},"studyName":{"ref":"StudyName","required":true}}}],"validators":{}},
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "StatusCodes.UNAUTHORIZED": {
        "dataType": "refEnum",
        "enums": [401],
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "InvalidAuthorizationTokenError": {
        "dataType": "refObject",
        "properties": {
            "name": {"dataType":"string","required":true},
            "message": {"dataType":"enum","enums":["No or invalid authorization token provided"],"default":"No or invalid authorization token provided"},
            "stack": {"dataType":"string"},
            "causedBy": {"dataType":"any"},
            "statusCode": {"ref":"StatusCodes.UNAUTHORIZED","default":401},
            "errorCode": {"dataType":"enum","enums":["INVALID_AUTHORIZATION_TOKEN"],"default":"INVALID_AUTHORIZATION_TOKEN"},
        },
        "additionalProperties": false,
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "StatusCodes.FORBIDDEN": {
        "dataType": "refEnum",
        "enums": [403],
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "MissingApiRoleError": {
        "dataType": "refObject",
        "properties": {
            "name": {"dataType":"string","required":true},
            "message": {"dataType":"string","required":true},
            "stack": {"dataType":"string"},
            "causedBy": {"dataType":"any"},
            "statusCode": {"ref":"StatusCodes.FORBIDDEN","default":403},
            "errorCode": {"dataType":"enum","enums":["MISSING_API_ROLE"],"default":"MISSING_API_ROLE"},
        },
        "additionalProperties": false,
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "StudyNotFoundError": {
        "dataType": "refObject",
        "properties": {
            "name": {"dataType":"string","required":true},
            "message": {"dataType":"string","required":true},
            "stack": {"dataType":"string"},
        },
        "additionalProperties": false,
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "QuestionnaireInstanceNotFoundError": {
        "dataType": "refObject",
        "properties": {
            "name": {"dataType":"string","required":true},
            "message": {"dataType":"string","required":true},
            "stack": {"dataType":"string"},
        },
        "additionalProperties": false,
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "Error": {
        "dataType": "refObject",
        "properties": {
            "name": {"dataType":"string","required":true},
            "message": {"dataType":"string","required":true},
            "stack": {"dataType":"string"},
        },
        "additionalProperties": false,
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "Pseudonym": {
        "dataType": "refAlias",
        "type": {"dataType":"string","validators":{"pattern":{"value":"^[a-z0-9]+-[0-9]+$"}}},
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "Pick_QuestionnaireInstanceDto.status-or-releaseVersion-or-progress_": {
        "dataType": "refAlias",
        "type": {"dataType":"nestedObjectLiteral","nestedProperties":{"status":{"ref":"QuestionnaireInstanceStatus","required":true},"progress":{"dataType":"integer","required":true},"releaseVersion":{"dataType":"integer","required":true}},"validators":{}},
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "PatchQuestionnaireInstanceResponseDto": {
        "dataType": "refAlias",
        "type": {"ref":"Pick_QuestionnaireInstanceDto.status-or-releaseVersion-or-progress_","validators":{}},
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "InvalidQuestionnaireCycleUnitError": {
        "dataType": "refObject",
        "properties": {
            "name": {"dataType":"string","required":true},
            "message": {"dataType":"string","required":true},
            "stack": {"dataType":"string"},
        },
        "additionalProperties": false,
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "InvalidStatusTransitionError": {
        "dataType": "refObject",
        "properties": {
            "name": {"dataType":"string","required":true},
            "message": {"dataType":"string","required":true},
            "stack": {"dataType":"string"},
        },
        "additionalProperties": false,
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "ReleaseNeedsAnswersError": {
        "dataType": "refObject",
        "properties": {
            "name": {"dataType":"string","required":true},
            "message": {"dataType":"string","required":true},
            "stack": {"dataType":"string"},
        },
        "additionalProperties": false,
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "ResourceID": {
        "dataType": "refAlias",
        "type": {"dataType":"integer","validators":{}},
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "QuestionnaireInstanceIdentifier": {
        "dataType": "refAlias",
        "type": {"dataType":"union","subSchemas":[{"ref":"ResourceID"},{"ref":"CustomName"}],"validators":{}},
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "Pick_QuestionnaireInstanceDto.status_": {
        "dataType": "refAlias",
        "type": {"dataType":"nestedObjectLiteral","nestedProperties":{"status":{"ref":"QuestionnaireInstanceStatus","required":true}},"validators":{}},
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "PatchQuestionnaireInstanceRequestDto": {
        "dataType": "refAlias",
        "type": {"ref":"Pick_QuestionnaireInstanceDto.status_","validators":{}},
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "ExportBoolean": {
        "dataType": "refEnum",
        "enums": ["T","F"],
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "AnswerStatus": {
        "dataType": "refEnum",
        "enums": ["pending_participant_answer","expired_answer","latest_study_assistant_answer","in_progress_participant_answer","modifiable_participant_answer","final_participant_answer"],
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "Record_string.string-or-number-or-boolean-or-null_": {
        "dataType": "refAlias",
        "type": {"dataType":"nestedObjectLiteral","nestedProperties":{},"additionalProperties":{"dataType":"union","subSchemas":[{"dataType":"string"},{"dataType":"double"},{"dataType":"boolean"}]},"validators":{}},
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "QuestionaireAnswersDto": {
        "dataType": "refObject",
        "properties": {
            "participant": {"dataType":"string","required":true},
            "is_test_participant": {"ref":"ExportBoolean","required":true},
            "questionnaire_name": {"dataType":"string","required":true},
            "questionnaire_id": {"dataType":"integer","required":true},
            "questionnaire_version": {"dataType":"integer","required":true,"validators":{"minimum":{"value":1}}},
            "questionnaire_cycle": {"dataType":"integer","required":true,"validators":{"minimum":{"value":1}}},
            "questionnaire_date_of_issue": {"dataType":"string","required":true},
            "answer_date": {"dataType":"string"},
            "answer_status": {"ref":"AnswerStatus","required":true},
            "answers": {"ref":"Record_string.string-or-number-or-boolean-or-null_","required":true},
        },
        "additionalProperties": false,
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "QuestionnaireInstanceAnswersNotFoundError": {
        "dataType": "refObject",
        "properties": {
            "name": {"dataType":"string","required":true},
            "message": {"dataType":"string","required":true},
            "stack": {"dataType":"string"},
        },
        "additionalProperties": false,
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "TextValue": {
        "dataType": "refAlias",
        "type": {"dataType":"string","validators":{}},
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "Pzn": {
        "dataType": "refAlias",
        "type": {"dataType":"string","validators":{"pattern":{"value":"^-[0-9]{8}$"}}},
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "IsoDateString": {
        "dataType": "refAlias",
        "type": {"dataType":"string","validators":{"pattern":{"value":"^\\d{4}-\\d{2}-\\d{2}$"}}},
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "IsoTimestampString": {
        "dataType": "refAlias",
        "type": {"dataType":"string","validators":{}},
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "SingleSelectValue": {
        "dataType": "refAlias",
        "type": {"dataType":"integer","validators":{}},
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "MultipleSelectValue": {
        "dataType": "refAlias",
        "type": {"dataType":"array","array":{"dataType":"integer"},"validators":{}},
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "SampleId": {
        "dataType": "refAlias",
        "type": {"dataType":"string","validators":{"pattern":{"value":"^([A-Z]+-)?[0-9]+$"}}},
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "SampleDto": {
        "dataType": "refObject",
        "properties": {
            "sampleId": {"ref":"SampleId","required":true},
            "dummySampleId": {"ref":"SampleId"},
        },
        "additionalProperties": false,
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "base64file": {
        "dataType": "refAlias",
        "type": {"dataType":"string","validators":{"pattern":{"value":"^data:(\\w+\\/[-+.\\w]+);base64,(.+)$"}}},
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "UserFileDto": {
        "dataType": "refObject",
        "properties": {
            "file": {"ref":"base64file","required":true},
            "fileName": {"dataType":"string","required":true},
        },
        "additionalProperties": false,
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "AnswerValue": {
        "dataType": "refAlias",
        "type": {"dataType":"union","subSchemas":[{"dataType":"enum","enums":[null]},{"ref":"TextValue"},{"ref":"Pzn"},{"ref":"IsoDateString"},{"ref":"IsoTimestampString"},{"ref":"SingleSelectValue"},{"ref":"MultipleSelectValue"},{"ref":"SampleDto"},{"ref":"UserFileDto"}],"validators":{}},
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "Required_PostAnswerRequestDto_": {
        "dataType": "refAlias",
        "type": {"dataType":"nestedObjectLiteral","nestedProperties":{"questionVariableName":{"dataType":"string","required":true},"answerOptionVariableName":{"dataType":"string","required":true},"value":{"ref":"AnswerValue","required":true},"dateOfRelease":{"dataType":"string","required":true}},"validators":{}},
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "AnswerTypeKeys": {
        "dataType": "refAlias",
        "type": {"dataType":"enum","enums":["None","SingleSelect","MultiSelect","Number","Text","Date","Sample","PZN","Image","Timestamp","File"],"validators":{}},
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "PostAnswerResponseDto": {
        "dataType": "refAlias",
        "type": {"dataType":"intersection","subSchemas":[{"ref":"Required_PostAnswerRequestDto_"},{"dataType":"nestedObjectLiteral","nestedProperties":{"type":{"ref":"AnswerTypeKeys","required":true},"version":{"dataType":"integer","required":true}}}],"validators":{}},
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "CouldNotCreateOrUpdateAnswersError": {
        "dataType": "refObject",
        "properties": {
            "name": {"dataType":"string","required":true},
            "message": {"dataType":"string","required":true},
            "stack": {"dataType":"string"},
        },
        "additionalProperties": false,
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
    "PostAnswerRequestDto": {
        "dataType": "refObject",
        "properties": {
            "questionVariableName": {"dataType":"string","required":true},
            "answerOptionVariableName": {"dataType":"string","required":true},
            "value": {"ref":"AnswerValue","required":true},
            "dateOfRelease": {"ref":"IsoTimestampString"},
        },
        "additionalProperties": false,
    },
    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
};
const templateService = new HapiTemplateService(
  models,
  {"noImplicitAdditionalProperties":"throw-on-extras","bodyCoercion":true},
  { boomify, isBoom },
);

// WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa

export function RegisterRoutes(server: any) {
    // ###########################################################################################################
    //  NOTE: If you do not see routes for all of your controllers in this file, then you might not have informed tsoa of where to look
    //      Please look into the "controllerPathGlobs" config option described in the readme: https://github.com/lukeautry/tsoa
    // ###########################################################################################################
        const argsQuestionnaireInstanceController_getQuestionnaireInstances: Record<string, TsoaRoute.ParameterSchema> = {
            studyName: {"in":"path","name":"studyName","required":true,"ref":"StudyName"},
            pseudonym: {"in":"path","name":"pseudonym","required":true,"ref":"Pseudonym"},
            questionnaireCustomName: {"in":"query","name":"questionnaireCustomName","ref":"CustomName"},
            status: {"in":"query","name":"status","ref":"QuestionnaireInstanceStatus"},
        };
        server.route({
            method: 'get',
            path: '/public/studies/{studyName}/participants/{pseudonym}/questionnaire-instances',
            options: {
                pre: [
                    {
                      method: authenticateMiddleware([{"jwt-public":["public-api-mdat"]}])
                    },
                    ...(fetchMiddlewares<RouteOptionsPreAllOptions>(QuestionnaireInstanceController)),
                    ...(fetchMiddlewares<RouteOptionsPreAllOptions>(QuestionnaireInstanceController.prototype.getQuestionnaireInstances)),
                ],
                handler: function QuestionnaireInstanceController_getQuestionnaireInstances(request: Request, h: ResponseToolkit) {

                    let validatedArgs: any[] = [];
                    try {
                        validatedArgs = templateService.getValidatedArgs({ args: argsQuestionnaireInstanceController_getQuestionnaireInstances, request, h });
                    } catch (err) {
                        const error = err as any;
                        if (isBoom(error)) {
                            throw error;
                        }

                        const boomErr = boomify(error instanceof Error ? error : new Error(error.message));
                        boomErr.output.statusCode = error.status || 500;
                        boomErr.output.payload = {
                            name: error.name,
                            fields: error.fields,
                            message: error.message,
                        } as unknown as Payload;
                        throw boomErr;
                    }

                    const controller = new QuestionnaireInstanceController();

                    return templateService.apiHandler({
                      methodName: 'getQuestionnaireInstances',
                      controller,
                      h,
                      validatedArgs,
                      successStatus: 200,
                    });
                }
            }
        });
        // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
        const argsQuestionnaireInstanceController_patchQuestionnaireInstance: Record<string, TsoaRoute.ParameterSchema> = {
            studyName: {"in":"path","name":"studyName","required":true,"ref":"StudyName"},
            pseudonym: {"in":"path","name":"pseudonym","required":true,"ref":"Pseudonym"},
            identifier: {"in":"path","name":"identifier","required":true,"ref":"QuestionnaireInstanceIdentifier"},
            questionnaire: {"in":"body","name":"questionnaire","required":true,"ref":"PatchQuestionnaireInstanceRequestDto"},
        };
        server.route({
            method: 'patch',
            path: '/public/studies/{studyName}/participants/{pseudonym}/questionnaire-instances/{identifier}',
            options: {
                pre: [
                    {
                      method: authenticateMiddleware([{"jwt-public":["public-api-mdat"]}])
                    },
                    ...(fetchMiddlewares<RouteOptionsPreAllOptions>(QuestionnaireInstanceController)),
                    ...(fetchMiddlewares<RouteOptionsPreAllOptions>(QuestionnaireInstanceController.prototype.patchQuestionnaireInstance)),
                ],
                handler: function QuestionnaireInstanceController_patchQuestionnaireInstance(request: Request, h: ResponseToolkit) {

                    let validatedArgs: any[] = [];
                    try {
                        validatedArgs = templateService.getValidatedArgs({ args: argsQuestionnaireInstanceController_patchQuestionnaireInstance, request, h });
                    } catch (err) {
                        const error = err as any;
                        if (isBoom(error)) {
                            throw error;
                        }

                        const boomErr = boomify(error instanceof Error ? error : new Error(error.message));
                        boomErr.output.statusCode = error.status || 500;
                        boomErr.output.payload = {
                            name: error.name,
                            fields: error.fields,
                            message: error.message,
                        } as unknown as Payload;
                        throw boomErr;
                    }

                    const controller = new QuestionnaireInstanceController();

                    return templateService.apiHandler({
                      methodName: 'patchQuestionnaireInstance',
                      controller,
                      h,
                      validatedArgs,
                      successStatus: 200,
                    });
                }
            }
        });
        // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
        const argsQuestionnaireInstanceController_getQuestionnaireInstanceAnswers: Record<string, TsoaRoute.ParameterSchema> = {
            studyName: {"in":"path","name":"studyName","required":true,"ref":"StudyName"},
            pseudonym: {"in":"path","name":"pseudonym","required":true,"ref":"Pseudonym"},
            identifier: {"in":"path","name":"identifier","required":true,"ref":"QuestionnaireInstanceIdentifier"},
        };
        server.route({
            method: 'get',
            path: '/public/studies/{studyName}/participants/{pseudonym}/questionnaire-instances/{identifier}/answers',
            options: {
                pre: [
                    {
                      method: authenticateMiddleware([{"jwt-public":["public-api-mdat"]}])
                    },
                    ...(fetchMiddlewares<RouteOptionsPreAllOptions>(QuestionnaireInstanceController)),
                    ...(fetchMiddlewares<RouteOptionsPreAllOptions>(QuestionnaireInstanceController.prototype.getQuestionnaireInstanceAnswers)),
                ],
                handler: function QuestionnaireInstanceController_getQuestionnaireInstanceAnswers(request: Request, h: ResponseToolkit) {

                    let validatedArgs: any[] = [];
                    try {
                        validatedArgs = templateService.getValidatedArgs({ args: argsQuestionnaireInstanceController_getQuestionnaireInstanceAnswers, request, h });
                    } catch (err) {
                        const error = err as any;
                        if (isBoom(error)) {
                            throw error;
                        }

                        const boomErr = boomify(error instanceof Error ? error : new Error(error.message));
                        boomErr.output.statusCode = error.status || 500;
                        boomErr.output.payload = {
                            name: error.name,
                            fields: error.fields,
                            message: error.message,
                        } as unknown as Payload;
                        throw boomErr;
                    }

                    const controller = new QuestionnaireInstanceController();

                    return templateService.apiHandler({
                      methodName: 'getQuestionnaireInstanceAnswers',
                      controller,
                      h,
                      validatedArgs,
                      successStatus: 200,
                    });
                }
            }
        });
        // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
        const argsQuestionnaireInstanceController_postQuestionnaireInstanceAnswers: Record<string, TsoaRoute.ParameterSchema> = {
            studyName: {"in":"path","name":"studyName","required":true,"ref":"StudyName"},
            pseudonym: {"in":"path","name":"pseudonym","required":true,"ref":"Pseudonym"},
            identifier: {"in":"path","name":"identifier","required":true,"ref":"QuestionnaireInstanceIdentifier"},
            answers: {"in":"body","name":"answers","required":true,"dataType":"array","array":{"dataType":"refObject","ref":"PostAnswerRequestDto"}},
        };
        server.route({
            method: 'post',
            path: '/public/studies/{studyName}/participants/{pseudonym}/questionnaire-instances/{identifier}/answers',
            options: {
                pre: [
                    {
                      method: authenticateMiddleware([{"jwt-public":["public-api-mdat"]}])
                    },
                    ...(fetchMiddlewares<RouteOptionsPreAllOptions>(QuestionnaireInstanceController)),
                    ...(fetchMiddlewares<RouteOptionsPreAllOptions>(QuestionnaireInstanceController.prototype.postQuestionnaireInstanceAnswers)),
                ],
                handler: function QuestionnaireInstanceController_postQuestionnaireInstanceAnswers(request: Request, h: ResponseToolkit) {

                    let validatedArgs: any[] = [];
                    try {
                        validatedArgs = templateService.getValidatedArgs({ args: argsQuestionnaireInstanceController_postQuestionnaireInstanceAnswers, request, h });
                    } catch (err) {
                        const error = err as any;
                        if (isBoom(error)) {
                            throw error;
                        }

                        const boomErr = boomify(error instanceof Error ? error : new Error(error.message));
                        boomErr.output.statusCode = error.status || 500;
                        boomErr.output.payload = {
                            name: error.name,
                            fields: error.fields,
                            message: error.message,
                        } as unknown as Payload;
                        throw boomErr;
                    }

                    const controller = new QuestionnaireInstanceController();

                    return templateService.apiHandler({
                      methodName: 'postQuestionnaireInstanceAnswers',
                      controller,
                      h,
                      validatedArgs,
                      successStatus: 200,
                    });
                }
            }
        });
        // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
        const argsQuestionnaireController_getQuestionnaireAnswers: Record<string, TsoaRoute.ParameterSchema> = {
            studyName: {"in":"path","name":"studyName","required":true,"ref":"StudyName"},
            identifier: {"in":"path","name":"identifier","required":true,"dataType":"double"},
        };
        server.route({
            method: 'get',
            path: '/public/studies/{studyName}/questionnaire/{identifier}/answers',
            options: {
                pre: [
                    {
                      method: authenticateMiddleware([{"jwt-public":["public-api-mdat"]}])
                    },
                    ...(fetchMiddlewares<RouteOptionsPreAllOptions>(QuestionnaireController)),
                    ...(fetchMiddlewares<RouteOptionsPreAllOptions>(QuestionnaireController.prototype.getQuestionnaireAnswers)),
                ],
                handler: function QuestionnaireController_getQuestionnaireAnswers(request: Request, h: ResponseToolkit) {

                    let validatedArgs: any[] = [];
                    try {
                        validatedArgs = templateService.getValidatedArgs({ args: argsQuestionnaireController_getQuestionnaireAnswers, request, h });
                    } catch (err) {
                        const error = err as any;
                        if (isBoom(error)) {
                            throw error;
                        }

                        const boomErr = boomify(error instanceof Error ? error : new Error(error.message));
                        boomErr.output.statusCode = error.status || 500;
                        boomErr.output.payload = {
                            name: error.name,
                            fields: error.fields,
                            message: error.message,
                        } as unknown as Payload;
                        throw boomErr;
                    }

                    const controller = new QuestionnaireController();

                    return templateService.apiHandler({
                      methodName: 'getQuestionnaireAnswers',
                      controller,
                      h,
                      validatedArgs,
                      successStatus: 200,
                    });
                }
            }
        });
        // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa


    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa

    function authenticateMiddleware(security: TsoaRoute.Security[] = []) {
        return async function runAuthenticationMiddleware(request: any, h: any) {

            // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa

            // keep track of failed auth attempts so we can hand back the most
            // recent one.  This behavior was previously existing so preserving it
            // here
            const failedAttempts: any[] = [];
            const pushAndRethrow = (error: any) => {
                failedAttempts.push(error);
                throw error;
            };

            const secMethodOrPromises: Promise<any>[] = [];
            for (const secMethod of security) {
                if (Object.keys(secMethod).length > 1) {
                    const secMethodAndPromises: Promise<any>[] = [];

                    for (const name in secMethod) {
                        secMethodAndPromises.push(
                            hapiAuthentication(request, name, secMethod[name])
                                .catch(pushAndRethrow)
                        );
                    }

                    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa

                    secMethodOrPromises.push(Promise.all(secMethodAndPromises)
                        .then(users => { return users[0]; }));
                } else {
                    for (const name in secMethod) {
                        secMethodOrPromises.push(
                            hapiAuthentication(request, name, secMethod[name])
                                .catch(pushAndRethrow)
                        );
                    }
                }
            }

            // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa

            try {
                request['user'] = await Promise.any(secMethodOrPromises);
                return request['user'];
            }
            catch(err) {
                // Show most recent error as response
                const error = failedAttempts.pop();
                if (isBoom(error)) {
                    throw error;
                }

                const boomErr = boomify(error instanceof Error ? error : new Error(error.message));
                boomErr.output.statusCode = error.status || 401;
                boomErr.output.payload = {
                    name: error.name,
                    message: error.message,
                } as unknown as Payload;

                throw boomErr;
            }

            // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
        }
    }


    // WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
}

// WARNING: This file was auto-generated with tsoa. Please do not modify it. Re-run tsoa to re-generate this file: https://github.com/lukeautry/tsoa
