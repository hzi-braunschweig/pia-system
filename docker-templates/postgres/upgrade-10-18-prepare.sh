#!/bin/bash

#
# SPDX-FileCopyrightText: 2026 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
#
# SPDX-License-Identifier: AGPL-3.0-or-later
#

set -e

export MIGRATION_MARKER=/migration-markers/.migration-10-18-done

if [ -z "$(ls -A /old-data/ 2>/dev/null)" ]; then
    echo "⚠️ /old-data/ is empty, skipping migration"
    touch $MIGRATION_MARKER
    exit 0
fi

if [ -e $MIGRATION_MARKER ]; then
    echo "✅ migration from PostgreSQL 10 to 18 is already completed"
    exit 0
fi

echo "🚀 starting PostgreSQL 10 to 18 migration"
echo "🧹 cleaning migration and destination data directories"
rm -rf /migration-data/{*,.*}
rm -rf /new-data/{*,.*}

echo "📥 copying data from /old-data to /migration-data for migration"
cp -r /old-data/. /migration-data/

echo "🧹 cleaning up migration data (removing postmaster.pid)"
rm -f /migration-data/postmaster.pid

echo "🔒 fixing filesystem access rights for postgres user"
chown -R postgres /new-data/
chown -R postgres /migration-data/

chmod og-rwx /migration-data/
chmod og-rwx /new-data/

echo "🏗️ preparing configuration directory /var/lib/postgresql/data/"
mkdir -p /var/lib/postgresql/data/
chown -R postgres /var/lib/postgresql/data/

echo "⚙️ executing PostgreSQL upgrade script"
su postgres -c /upgrade-10-18-execute.sh
