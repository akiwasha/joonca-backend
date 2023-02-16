#!/usr/bin/env bash

ARG_ENV="production"

set -e # terminate on first failure

ROOT_DIR="$(cd -P "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

DOCKER_IMAGE=docker.io/bitnami/mongodb
DOCKER_IMAGE_TAG=4.4.1-debian-10-r39

MONGODB_HOST=host.docker.internal
MONGODB_PORT=47017
MONGODB_USERNAME=root
MONGODB_PASSWORD=$(source .env; echo $MONGODB_ROOT_PASSWORD)
MONGODB_DBNAME=joonca

# BACKUP_DIR=$(mktemp -d)
BACKUP_DIR=${ROOT_DIR}/../data/backup
BACKUP_FILE=production_${MONGODB_DBNAME}_${DOCKER_IMAGE_TAG}_$(date +%Y%m%d-%H%M%S).gz

# Dump production database
>&2 echo "Performing database backup from env=\"${ARG_ENV}\" to file=\"${BACKUP_FILE}\" ..."
docker run -it --rm \
  --volume ${BACKUP_DIR}:/backups \
  --env PGPASSWORD=${MONGODB_PASSWORD} \
  --entrypoint /opt/bitnami/mongodb/bin/mongodump ${DOCKER_IMAGE}:${DOCKER_IMAGE_TAG} \
  --host=${MONGODB_HOST} --port=${MONGODB_PORT} \
  --username=${MONGODB_USERNAME} --password=${MONGODB_PASSWORD} \
  --archive=/backups/${BACKUP_FILE} --gzip --verbose

echo $BACKUP_FILE
