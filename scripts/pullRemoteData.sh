#!/bin/bash

# Ansi color code variables
INFO="\033[32m\033[1m[INFO]\033[22m\033[39m"
WARN="\033[33m\033[1m[WARN]\033[22m\033[39m"
ANSI_YELLOW="\e[0;33m"
ANSI_CYAN="\e[0;36m"
ANSI_RESET="\e[0m"
function logInfo {
  echo -e "${INFO} ${ANSI_CYAN}${1}${ANSI_RESET}"
}
function logError {
  echo -e "${WARN} ${ANSI_YELLOW}${1}${ANSI_RESET}"
}
askif () {
  echo -ne "\n${WARN} $1 Proceed? [y/N]:"
  if [[ -z $force && -z $yes ]]; then read $2; else echo "y"; eval $2="y"; fi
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
  --staging)
    argsEnv="staging"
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
KUBE_ENV=${argsEnv:-"production"}

askif "About to pull app data from environment=\"${KUBE_ENV}\"\n" "doContinue";
if [[ $doContinue != "y" ]]; then
  echo -e "${WARN} User aborted operation!"
  exit 0
fi

trap finish EXIT
trap finish SIGTERM SIGINT
function finish {
  logInfo "\nCleanup on exit ..."
  kill $MONGODB_PORT_FORWARD_PID 2> /dev/null
  kill $REDIS_PORT_FORWARD_PID 2> /dev/null
}

## Environment

SSH_USER=${argsUser:-"mgcrea"}
SSH_SERVER=${argsServer:-"ns3173882"}
DOCKER_LOCALHOST=host.docker.internal
KUBE_NAMESPACE="joonca-backend-2-${KUBE_ENV}"
# export KUBECONFIG="/Users/olivier/Projects/k8s-configs/servers/barberine/config/admin.conf"

## MongoDB

if [[ $WITH_ALL == "1" || $WITH_MONGO == "1" ]]; then
MONGODB_DOCKER_IMAGE=mongo:4
MONGODB_HELM_RELEASE="joonca-mongodb-${KUBE_ENV}"
MONGODB_ROOT_PASSWORD=$(kubectl get secret --namespace ${KUBE_NAMESPACE} ${MONGODB_HELM_RELEASE} -o jsonpath="{.data.mongodb-root-password}" | base64 --decode)
MONGODB_DUMP_DIRECTORY=/tmp/joonca_mongodb
MONGODB_DEFAULT_PORT=27017
MONGODB_FORWARD_PORT=47017
MONGODB_RESTORE_PORT=27017
MONGODB_KUBE_SERVICE=${MONGODB_HELM_RELEASE}-headless
MONGODB_KUBE_POD=${MONGODB_HELM_RELEASE}-0

logInfo "\n> Setting up mongodb port-forwarding for service=\"svc/${MONGODB_KUBE_SERVICE}\" on namespace=\"${KUBE_NAMESPACE}\" ..."
# kubectl port-forward --namespace ${KUBE_NAMESPACE} service/${MONGODB_KUBE_SERVICE} ${MONGODB_FORWARD_PORT}:${MONGODB_DEFAULT_PORT} 2> /dev/null &
kubectl port-forward --namespace ${KUBE_NAMESPACE} pod/${MONGODB_KUBE_POD} ${MONGODB_FORWARD_PORT}:${MONGODB_DEFAULT_PORT} 2> /dev/null &
MONGODB_PORT_FORWARD_PID=$!

logInfo "\n> Performing mongodb database dump to directory=\"${MONGODB_DUMP_DIRECTORY}\" ..."
rm -rf "${MONGODB_DUMP_DIRECTORY}"
mkdir -p "${MONGODB_DUMP_DIRECTORY}" 2> /dev/null
docker run -it --rm --volume "${MONGODB_DUMP_DIRECTORY}:${MONGODB_DUMP_DIRECTORY}" ${MONGODB_DOCKER_IMAGE} \
  mongodump \
  --host ${DOCKER_LOCALHOST} --port ${MONGODB_FORWARD_PORT} \
  --authenticationDatabase admin -u root -p ${MONGODB_ROOT_PASSWORD} \
  --out ${MONGODB_DUMP_DIRECTORY}
  # --readPreference 'secondary' \
[[ $? != "0" ]] && { logError "mongodb dump failed!"; exit $?; }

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
REDIS_HELM_RELEASE="joonca-redis-${KUBE_ENV}"
REDIS_PASSWORD=$(kubectl get secret/${REDIS_HELM_RELEASE} --namespace ${KUBE_NAMESPACE} -o jsonpath="{.data.redis-password}" | base64 --decode)
REDIS_PVC_VOLUME_NAME=$(kubectl get pvc/redis-data-joonca-redis-${KUBE_ENV}-master-0 --namespace ${KUBE_NAMESPACE} -o jsonpath="{.spec.volumeName}")
REDIS_LONGHORN_DEVICE="/dev/longhorn/${REDIS_PVC_VOLUME_NAME}"
REDIS_REMOTE_DIRECTORY="/tmp${REDIS_LONGHORN_DEVICE}"
REDIS_LOCAL_DIRECTORY="./data/redis"
REDIS_DEFAULT_PORT=6379
REDIS_FORWARD_PORT=8379
REDIS_KUBE_SERVICE=redis-master

logInfo "\n> Setting up redis port-forwarding for service=\"svc/${REDIS_KUBE_SERVICE}\" on namespace=\"${KUBE_NAMESPACE}\" ..."
kubectl port-forward --namespace ${KUBE_NAMESPACE} service/${REDIS_KUBE_SERVICE} ${REDIS_FORWARD_PORT}:${REDIS_DEFAULT_PORT} 2> /dev/null &
REDIS_PORT_FORWARD_PID=$!

logInfo "\n> Performing redis database dump to directory=\"${REDIS_DUMP_DIRECTORY}\" ..."
rm -rf "${REDIS_DUMP_DIRECTORY}"
mkdir -p "${REDIS_DUMP_DIRECTORY}" 2> /dev/null
docker run -it --rm ${REDIS_DOCKER_IMAGE} \
  redis-cli \
  -h ${DOCKER_LOCALHOST} -p ${REDIS_FORWARD_PORT} -a ${REDIS_PASSWORD} \
  bgsave
[[ $? != "0" ]] && { logError "redis bgsave failed!"; exit $?; }

logInfo "\n> Performing remote database restore from directory=\"${REDIS_REMOTE_DIRECTORY}\" ..."
docker-compose stop redis;
rsync -avzP --no-perms --no-owner --no-group --rsync-path "sudo rsync" --delete-after \
  ${SSH_USER}@${SSH_SERVER}:${REDIS_REMOTE_DIRECTORY}/ ${REDIS_LOCAL_DIRECTORY} \
  ${@:2};
docker-compose start redis;
fi

## Data

if [[ $WITH_ALL == "1" || $WITH_DATA == "1" ]]; then
DATA_PVC_VOLUME_NAME=$(kubectl get pvc/datadir-joonca-backend-${KUBE_ENV}-storage-0 --namespace ${KUBE_NAMESPACE} -o jsonpath="{.spec.volumeName}")
DATA_LONGHORN_DEVICE="/dev/longhorn/${DATA_PVC_VOLUME_NAME}"
DATA_REMOTE_DIRECTORY="/tmp${DATA_LONGHORN_DEVICE}"
DATA_LOCAL_DIRECTORY="./data/storage"
logInfo "\n> Performing data rsync from directory=\"${DATA_REMOTE_DIRECTORY}\" ..."
ssh ${SSH_USER}@${SSH_SERVER} "sh -c \"mkdir -p ${DATA_REMOTE_DIRECTORY} 2>/dev/null; sudo mount ${DATA_LONGHORN_DEVICE} ${DATA_REMOTE_DIRECTORY}\""
[[ $? != "0" ]] && { logError "data device mount failed!"; exit $?; }
rsync -avzP --no-perms --no-owner --no-group --rsync-path "sudo rsync" --delete-after \
  ${SSH_USER}@${SSH_SERVER}:${DATA_REMOTE_DIRECTORY}/ ${DATA_LOCAL_DIRECTORY} \
  ${@:2};
ssh ${SSH_USER}@${SSH_SERVER} "sudo umount -f ${DATA_REMOTE_DIRECTORY}"
fi

logInfo "\nAll good!"
