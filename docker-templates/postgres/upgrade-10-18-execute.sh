#!/bin/bash

#
# SPDX-FileCopyrightText: 2026 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
#
# SPDX-License-Identifier: AGPL-3.0-or-later
#

set -e

echo "📂 changing to /tmp directory"
cd /tmp

echo "📋 copying pg_hba.conf to destination data directory"
cp /migration-data/pg_hba.conf /var/lib/postgresql/data/pg_hba.conf

echo "⚠️  preventing 'The source cluster was not shut down cleanly.' error"
/usr/lib/postgresql/10/bin/pg_ctl start -w -D /migration-data/
/usr/lib/postgresql/10/bin/pg_ctl stop -w -D /migration-data/

echo "🔐 setting PGPASSWORD environment variable"
export PGPASSWORD=$POSTGRES_PASSWORD

echo "🏗️ initializing new PostgreSQL 18 data directory"
/usr/lib/postgresql/18/bin/initdb -U $POSTGRES_USER /new-data/

echo "🛡️ disabling checksums on new data directory"
/usr/lib/postgresql/18/bin/pg_checksums --disable --pgdata /new-data/

echo "🔄 upgrading database from PostgreSQL 10 to 18"
/usr/lib/postgresql/18/bin/pg_upgrade -b /usr/lib/postgresql/10/bin/ -B /usr/lib/postgresql/18/bin/ -d /migration-data/ -D /new-data/ -U $POSTGRES_USER

echo "✅ marking migration as completed"
touch $MIGRATION_MARKER

echo "✅ PostgreSQL 10 to 18 migration completed successfully"
exit 0
