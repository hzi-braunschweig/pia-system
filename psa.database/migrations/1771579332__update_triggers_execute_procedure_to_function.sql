/*
 * SPDX-FileCopyrightText: 2026 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

BEGIN;

-- Update triggers from EXECUTE PROCEDURE to EXECUTE FUNCTION
-- EXECUTE PROCEDURE is deprecated in PostgreSQL 11+ and replaced by EXECUTE FUNCTION

-- lab_results_notify_update
DROP TRIGGER IF EXISTS lab_results_notify_update ON public.lab_results;
CREATE TRIGGER lab_results_notify_update AFTER UPDATE ON public.lab_results FOR EACH ROW EXECUTE FUNCTION public.table_update_notify();

-- mark_condition_target_on_delete
DROP TRIGGER IF EXISTS mark_condition_target_on_delete ON public.conditions;
CREATE TRIGGER mark_condition_target_on_delete AFTER DELETE ON public.conditions FOR EACH ROW EXECUTE FUNCTION public.mark_condition_target();

-- mark_condition_target_on_insert
DROP TRIGGER IF EXISTS mark_condition_target_on_insert ON public.conditions;
CREATE TRIGGER mark_condition_target_on_insert AFTER INSERT ON public.conditions FOR EACH ROW EXECUTE FUNCTION public.mark_condition_target();

-- mark_condition_target_on_update
DROP TRIGGER IF EXISTS mark_condition_target_on_update ON public.conditions;
CREATE TRIGGER mark_condition_target_on_update AFTER UPDATE ON public.conditions FOR EACH ROW EXECUTE FUNCTION public.mark_condition_target();

-- questionnaire_instances_notify_update
DROP TRIGGER IF EXISTS questionnaire_instances_notify_update ON public.questionnaire_instances;
CREATE TRIGGER questionnaire_instances_notify_update AFTER UPDATE ON public.questionnaire_instances FOR EACH ROW EXECUTE FUNCTION public.table_update_notify();

-- questionnaires_notify_insert
DROP TRIGGER IF EXISTS questionnaires_notify_insert ON public.questionnaires;
CREATE TRIGGER questionnaires_notify_insert AFTER INSERT ON public.questionnaires FOR EACH ROW EXECUTE FUNCTION public.table_update_notify();

-- questionnaires_notify_update
DROP TRIGGER IF EXISTS questionnaires_notify_update ON public.questionnaires;
CREATE TRIGGER questionnaires_notify_update AFTER UPDATE ON public.questionnaires FOR EACH ROW EXECUTE FUNCTION public.table_update_notify();

-- update_updated_at_column_on_insert
DROP TRIGGER IF EXISTS update_updated_at_column_on_insert ON public.questionnaires;
CREATE TRIGGER update_updated_at_column_on_insert BEFORE INSERT ON public.questionnaires FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- update_updated_at_column_on_update
DROP TRIGGER IF EXISTS update_updated_at_column_on_update ON public.questionnaires;
CREATE TRIGGER update_updated_at_column_on_update BEFORE UPDATE ON public.questionnaires FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

COMMIT;
