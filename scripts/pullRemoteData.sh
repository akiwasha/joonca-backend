#!/bin/bash

# Ansi color code variables
red="\e[0;91m"
blue="\e[0;36m"
green="\e[0;92m"
reset="\e[0m"
function logInfo {
  echo -e "${blue}${1}${reset}"
}
function logSuccess {
  echo -e "${green}${1}${reset}"
}

# Flags & options
while test $# -gt 0; do
  case "$1" in
  --data)
    argsData="1"
    shift;;
  --redis)
    argsRedis="1"
    shift;;
  --mongo)
    argsMongo="1"
    shift;;
  --all)
    argsAll="1"
    shift;;
  *)
    break
    ;;
  esac
done
WITH_MONGO=${argsMongo:-"0"}
WITH_REDIS=${argsRedis:-"0"}
WITH_DATA=${argsData:-"0"}
WITH_ALL=${argsAll:-"0"}

trap finish EXIT
trap finish SIGTERM SIGINT

## Environment

SSH_USER=${argsUser:-"mgcrea"}
SSH_SERVER=${argsServer:-"joonca"}
DOCKER_LOCALHOST=host.docker.internal
KUBE_NAMESPACE="joonca"
export KUBECONFIG="/Users/olivier/Developer/kubernetes/servers/fr-23d5/config/admin.conf"

## MongoDB

if [[ $WITH_ALL == "1" || $WITH_MONGO == "1" ]]; then
MONGODB_DOCKER_IMAGE=mongo:4
MONGODB_ROOT_PASSWORD=$(kubectl get secret --namespace ${KUBE_NAMESPACE} mongodb -o jsonpath="{.data.mongodb-root-password}" | base64 --decode)
MONGODB_DUMP_DIRECTORY=/tmp/joonca_mongodb
MONGODB_DEFAULT_PORT=27017
MONGODB_DUMP_PORT=47017
MONGODB_RESTORE_PORT=27017
MONGODB_KUBE_SERVICE=mongodb

logInfo "\n> Setting up mongodb port-forwarding for service=\"svc/${MONGODB_KUBE_SERVICE}\" on namespace=\"${KUBE_NAMESPACE}\" ..."
kubectl port-forward --namespace ${KUBE_NAMESPACE} service/${MONGODB_KUBE_SERVICE} ${MONGODB_DUMP_PORT}:${MONGODB_DEFAULT_PORT} 2> /dev/null &
MONGODB_PORT_FORWARD_PID=$!

logInfo "\n> Performing mongodb database dump to directory=\"${MONGODB_DUMP_DIRECTORY}\" ..."
rm -rf "${MONGODB_DUMP_DIRECTORY}"
mkdir -p "${MONGODB_DUMP_DIRECTORY}" 2> /dev/null
docker run -it --rm --volume "${MONGODB_DUMP_DIRECTORY}:${MONGODB_DUMP_DIRECTORY}" ${MONGODB_DOCKER_IMAGE} \
  mongodump \
  --host ${DOCKER_LOCALHOST} --port ${MONGODB_DUMP_PORT} \
  --authenticationDatabase admin -u root -p ${MONGODB_ROOT_PASSWORD} \
  --out ${MONGODB_DUMP_DIRECTORY}
  # --readPreference 'secondary'

if [[ $? != "0" ]]; then
  exit $?
fi

logInfo "\n> Performing mongodb database restore from directory=\"${MONGODB_DUMP_DIRECTORY}\" ..."
docker run -it --rm --volume "${MONGODB_DUMP_DIRECTORY}:${MONGODB_DUMP_DIRECTORY}" ${MONGODB_DOCKER_IMAGE} \
  mongorestore \
  --nsInclude=joonca.* \
  --host ${DOCKER_LOCALHOST} --port ${MONGODB_RESTORE_PORT} \
  --stopOnError --bypassDocumentValidation \
  --drop ${MONGODB_DUMP_DIRECTORY}
fi

## Redis

if [[ $WITH_ALL == "1" || $WITH_REDIS == "1" ]]; then
REDIS_DOCKER_IMAGE=redis:6
REDIS_PASSWORD=$(kubectl get secret --namespace ${KUBE_NAMESPACE} redis -o jsonpath="{.data.redis-password}" | base64 --decode)
REDIS_REMOTE_DIRECTORY="/var/lib/kube-storage/joonca/datadir-redis-master-0"
REDIS_RESTORE_DIRECTORY="./data/redis"
REDIS_DEFAULT_PORT=6379
REDIS_DUMP_PORT=8379
REDIS_KUBE_SERVICE=redis-master

logInfo "\n> Setting up redis port-forwarding for service=\"svc/${REDIS_KUBE_SERVICE}\" on namespace=\"${KUBE_NAMESPACE}\" ..."
kubectl port-forward --namespace ${KUBE_NAMESPACE} service/${REDIS_KUBE_SERVICE} ${REDIS_DUMP_PORT}:${REDIS_DEFAULT_PORT} 2> /dev/null &
REDIS_PORT_FORWARD_PID=$!

logInfo "\n> Performing redis database dump to directory=\"${REDIS_DUMP_DIRECTORY}\" ..."
rm -rf "${REDIS_DUMP_DIRECTORY}"
mkdir -p "${REDIS_DUMP_DIRECTORY}" 2> /dev/null
docker run -it --rm ${REDIS_DOCKER_IMAGE} \
  redis-cli \
  -h ${DOCKER_LOCALHOST} -p ${REDIS_DUMP_PORT} -a ${REDIS_PASSWORD} \
  bgsave

if [[ $? != "0" ]]; then
  exit $?
fi

logInfo "\n> Performing remote database restore from directory=\"${REDIS_REMOTE_DIRECTORY}\" ..."
docker-compose stop redis;
rsync -avzP --no-perms --no-owner --no-group --rsync-path "sudo rsync" --delete-after \
  ${SSH_USER}@${SSH_SERVER}:${REDIS_REMOTE_DIRECTORY}/ ${REDIS_RESTORE_DIRECTORY} \
  ${@:2};
docker-compose start redis;
fi

## Data

if [[ $WITH_ALL == "1" || $WITH_DATA == "1" ]]; then
DATA_REMOTE_DIRECTORY="/var/lib/kube-storage/joonca/datadir-joonca-storage-0"
DATA_RESTORE_DIRECTORY="./data/storage"
logInfo "\n> Performing data rsync from directory=\"${DATA_REMOTE_DIRECTORY}\" ..."
rsync -avzP --no-perms --no-owner --no-group --rsync-path "sudo rsync" --delete-after \
  ${SSH_USER}@${SSH_SERVER}:${DATA_REMOTE_DIRECTORY}/ ${DATA_RESTORE_DIRECTORY} \
  ${@:2};
fi

logInfo "\nAll good!"

# Cleanup
function finish {
  logInfo "\nCleanup on exit ..."
  kill $MONGODB_PORT_FORWARD_PID 2> /dev/null
  kill $REDIS_PORT_FORWARD_PID 2> /dev/null
}
