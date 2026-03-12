FROM postgres:16-alpine
COPY 01-init-databases.sh /docker-entrypoint-initdb.d/
RUN chmod +x /docker-entrypoint-initdb.d/01-init-databases.sh
