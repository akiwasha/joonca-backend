#!/bin/bash

ARG_ENV="local"

# flags & options
while [ $# -ne 0 ]
do
  ARG="$1"
  shift # get rid of $1, we saved in ARG already
  case "$ARG" in
    --staging)
      ARG_ENV="staging"
      shift;;
    --production)
      ARG_ENV="production"
      shift;;
  esac
done

set -e # terminate on first failure

confirm () {
  >&2 echo -ne "$1\nDo you want to proceed? [y/N]:"
  read answer;
  if [[ $answer != 'y' && $answer != 'Y' ]]; then
    >&2 echo "User aborted operation, exiting ..."
    exit 1
  fi
}

ROOT_DIR="$(cd -P "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

DOCKER_IMAGE=docker.io/bitnami/mongodb
DOCKER_IMAGE_TAG=4.4.1-debian-10-r39

MONGODB_HOST=host.docker.internal
MONGODB_PORT=27017
MONGODB_USERNAME=root
MONGODB_PASSWORD=$(source .env; echo $MONGODB_ROOT_PASSWORD)
MONGODB_DBNAME=joonca

# BACKUP_DIR=$(mktemp -d)
BACKUP_DIR=${ROOT_DIR}/../data/backup
BACKUP_FILE=$(ls ${BACKUP_DIR} | grep ^${ARG_ENV}_ | tail -n1)
if [[ -z "$BACKUP_FILE" ]]; then
  echo "Did not found a suitable backup file from ${BACKUP_PREFIX} env!" >&2
  exit 1
fi;

# Restore to local database with pg_restore
confirm "Performing local database restore on port=\"${MONGODB_PORT}\" from env=\"${ARG_ENV}\" with file=\"${BACKUP_FILE}\" ..."
docker run -it --rm \
  --volume ${BACKUP_DIR}:/backups \
  --env PGPASSWORD=${MONGODB_PASSWORD} \
  --entrypoint /opt/bitnami/mongodb/bin/mongorestore ${DOCKER_IMAGE}:${DOCKER_IMAGE_TAG} \
  --host=${MONGODB_HOST} --port=${MONGODB_PORT} \
  --username=${MONGODB_USERNAME} --password=${MONGODB_PASSWORD} \
  --stopOnError --bypassDocumentValidation \
  --nsInclude=${MONGODB_DBNAME}.* \
  --drop --gzip --archive=/backups/${BACKUP_FILE}
