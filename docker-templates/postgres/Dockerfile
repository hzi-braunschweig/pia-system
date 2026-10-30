FROM postgres:18.1@sha256:1090bc3a8ccfb0b55f78a494d76f8d603434f7e4553543d6e807bc7bd6bbd17f AS base

# Do not update that version!
# We want to have excactly that version for upgrading
FROM postgres:10.21@sha256:b2baf8998630663d21370da06387c950e587071bdd307ee34e661cdcc7442bcc AS old

FROM busybox:1.37.0@sha256:1487d0af5f52b4ba31c7e465126ee2123fe3f2305d638e7827681e7cf6c83d5e AS patch
WORKDIR /
COPY --from=base /usr/local/bin/docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
# check that we are patching the correct file!
# if the postgres version changes and the file is changed
# we probably should also update our patch
RUN echo "1405387580614bc9a2a7f43218145395  /usr/local/bin/docker-entrypoint.sh" | md5sum -c
COPY docker-templates/postgres/migration.patch /migration.patch
# we need to patch the original docker-entrypoint
# so that it starts a local postgres, runs our migration
# scripts on that instance and stops it afterwards
RUN patch /usr/local/bin/docker-entrypoint.sh migration.patch

FROM base AS final

ENV TZ=UTC

# we still want the data to be on the "old" path
ENV PGDATA=/var/lib/postgresql/data/

COPY --from=patch /usr/local/bin/docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh

COPY --from=old /usr/lib/postgresql/10/ /usr/lib/postgresql/10/
COPY --from=old /usr/share/postgresql/10/ /usr/share/postgresql/10/

# Copy shared libraries needed by the old postgres:10 binaries.
# The library path differs per architecture (x86_64-linux-gnu vs aarch64-linux-gnu).
RUN --mount=from=old,src=/usr/lib/,dst=/old_usr_lib/ \
    ARCH_DIR=$(uname -m)-linux-gnu && \
    cp /old_usr_lib/${ARCH_DIR}/libssl.so.1.1 /usr/lib/${ARCH_DIR}/ && \
    cp /old_usr_lib/${ARCH_DIR}/libcrypto.so.1.1 /usr/lib/${ARCH_DIR}/ && \
    cp /old_usr_lib/${ARCH_DIR}/libldap_r-2.4.so.2 /usr/lib/${ARCH_DIR}/ && \
    cp /old_usr_lib/${ARCH_DIR}/libicui18n.so.57 /usr/lib/${ARCH_DIR}/ && \
    cp /old_usr_lib/${ARCH_DIR}/libicuuc.so.57 /usr/lib/${ARCH_DIR}/ && \
    cp /old_usr_lib/${ARCH_DIR}/liblber-2.4.so.2 /usr/lib/${ARCH_DIR}/ && \
    cp /old_usr_lib/${ARCH_DIR}/libicudata.so.57 /usr/lib/${ARCH_DIR}/

COPY docker-templates/postgres/upgrade-10-18-prepare.sh /upgrade-10-18-prepare.sh
COPY docker-templates/postgres/upgrade-10-18-execute.sh /upgrade-10-18-execute.sh
COPY docker-templates/postgres/apply_in_container.sh /apply_in_container.sh
COPY docker-templates/postgres/pg_hba.conf /tmp_config/pg_hba.conf
COPY docker-templates/postgres/pg_hba-temp_server.conf /etc/postgres/pg_hba-temp_server.conf
COPY docker-templates/postgres/postgresql.conf /tmp_config/postgresql.conf
COPY docker-templates/postgres/sql /usr/bin/

ARG DIR=.
COPY $DIR/db_init_scripts/*.* /docker-entrypoint-initdb.d/
COPY $DIR/migrations/*.* /migrations/

COPY --chmod=0755 psa.utils.scripts/logs-masking/custom-entrypoint.sh /custom-entrypoint.sh
ENTRYPOINT ["/custom-entrypoint.sh", "/usr/local/bin/docker-entrypoint.sh"]
CMD ["postgres"]
