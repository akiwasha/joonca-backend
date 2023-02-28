#!/usr/bin/env bash

set -e # terminate on first failure

ROOT_DIR="$(cd -P "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

DOCKER_IMAGE=docker.io/bitnami/mongodb
DOCKER_IMAGE_TAG=4.4.1-debian-10-r39

docker run -it --rm \
  --volume ${BACKUP_DIR}:/backups \
  --entrypoint /opt/bitnami/mongodb/bin/mongo \
  ${DOCKER_IMAGE}:${DOCKER_IMAGE_TAG} $@
