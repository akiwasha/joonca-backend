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
  --production)
    argsEnv="production"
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
KUBE_ENV=${argsEnv:-"staging"}

trap finish EXIT
trap finish SIGTERM SIGINT

## Environment

SSH_USER=${argsUser:-"mgcrea"}
SSH_SERVER=${argsServer:-"ns3173882"}
DOCKER_LOCALHOST=host.docker.internal
KUBE_NAMESPACE="joonca-backend-6-${KUBE_ENV}"
export KUBECONFIG="/Users/olivier/Projects/k8s-configs/servers/barberine/config/admin.conf"

## MongoDB

if [[ $WITH_ALL == "1" || $WITH_MONGO == "1" ]]; then
MONGODB_DOCKER_IMAGE=mongo:4
MONGODB_HELM_RELEASE="joonca-mongodb-${KUBE_ENV}"
MONGODB_ROOT_PASSWORD=$(kubectl get secret --namespace ${KUBE_NAMESPACE} ${MONGODB_HELM_RELEASE} -o jsonpath="{.data.mongodb-root-password}" | base64 --decode)
MONGODB_DUMP_DIRECTORY=/tmp/joonca_mongodb
MONGODB_DEFAULT_PORT=27017
MONGODB_RESTORE_PORT=37017
MONGODB_KUBE_SERVICE=${MONGODB_HELM_RELEASE}-headless

logInfo "\n> Setting up mongodb port-forwarding (${MONGODB_RESTORE_PORT}:${MONGODB_DEFAULT_PORT}) for service=\"svc/${MONGODB_KUBE_SERVICE}\" on namespace=\"${KUBE_NAMESPACE}\" ..."
kubectl port-forward --namespace ${KUBE_NAMESPACE} service/${MONGODB_KUBE_SERVICE} ${MONGODB_RESTORE_PORT}:${MONGODB_DEFAULT_PORT} 2> /dev/null &
MONGODB_PORT_FORWARD_PID=$!

logInfo "\n> Performing mongodb database restore from directory=\"${MONGODB_DUMP_DIRECTORY}\" ..."
docker run -it --rm --volume "${MONGODB_DUMP_DIRECTORY}:${MONGODB_DUMP_DIRECTORY}" ${MONGODB_DOCKER_IMAGE} \
  mongorestore \
  --nsInclude=joonca.* \
  --host ${DOCKER_LOCALHOST} --port ${MONGODB_RESTORE_PORT} \
  --authenticationDatabase admin -u root -p ${MONGODB_ROOT_PASSWORD} \
  --stopOnError --bypassDocumentValidation \
  --drop ${MONGODB_DUMP_DIRECTORY}
fi

## Redis

if [[ $WITH_ALL == "1" || $WITH_REDIS == "1" ]]; then
REDIS_DOCKER_IMAGE=redis:6
REDIS_HELM_RELEASE="joonca-redis-${KUBE_ENV}"
REDIS_PASSWORD=$(kubectl get secret --namespace ${KUBE_NAMESPACE} ${REDIS_HELM_RELEASE} -o jsonpath="{.data.redis-password}" | base64 --decode)
# REDIS_PVC=$(kubectl get pv --namespace ${KUBE_NAMESPACE} )
REDIS_LONGHORN_DEVICE="/dev/longhorn/pvc-14b42278-87a3-409c-a310-a4e072ba4841"
REDIS_REMOTE_DIRECTORY="/tmp${REDIS_LONGHORN_DEVICE}"
REDIS_LOCAL_DIRECTORY="./data/redis"
REDIS_DEFAULT_PORT=6379
REDIS_DUMP_PORT=8379
REDIS_KUBE_SERVICE=redis-master

logInfo "\n> Performing remote redis database restore from directory=\"${REDIS_REMOTE_DIRECTORY}\" ..."
# docker-compose stop redis;
ssh ${SSH_USER}@${SSH_SERVER} sh -c "mkdir -p ${REDIS_REMOTE_DIRECTORY} 2>/dev/null; sudo mount ${REDIS_LONGHORN_DEVICE} ${REDIS_REMOTE_DIRECTORY}"
rsync -avzP --no-perms --no-owner --no-group --rsync-path "sudo rsync" --delete-after \
  ${REDIS_LOCAL_DIRECTORY}/ ${SSH_USER}@${SSH_SERVER}:${REDIS_REMOTE_DIRECTORY}/
echo ssh ${SSH_USER}@${SSH_SERVER} "sudo umount -f ${REDIS_REMOTE_DIRECTORY}"
# docker-compose start redis;
fi

## Data

if [[ $WITH_ALL == "1" || $WITH_DATA == "1" ]]; then
DATA_LONGHORN_DEVICE="/dev/longhorn/pvc-b123a625-2d1c-4c24-a6d9-0ccefdd1f4a6"
DATA_REMOTE_DIRECTORY="/tmp${DATA_LONGHORN_DEVICE}"
DATA_LOCAL_DIRECTORY="./data/storage"
logInfo "\n> Performing data rsync from directory=\"${DATA_LOCAL_DIRECTORY}\" ..."
ssh ${SSH_USER}@${SSH_SERVER} sh -c "mkdir -p ${DATA_REMOTE_DIRECTORY} 2>/dev/null; sudo mount ${DATA_LONGHORN_DEVICE} ${DATA_REMOTE_DIRECTORY}"
rsync -avzP --no-perms --no-owner --no-group --rsync-path "sudo rsync" --delete-after \
  ${DATA_LOCAL_DIRECTORY}/ ${SSH_USER}@${SSH_SERVER}:${DATA_REMOTE_DIRECTORY}/
ssh ${SSH_USER}@${SSH_SERVER} "sudo umount -f ${DATA_REMOTE_DIRECTORY}"
fi

# if [[ $withData == "1" ]]; then
# echo -e "\n> Performing data rsync from directory=\"${REMOTE_DATADIR}\" ..."
# ssh -p2222 ${SSH_USER}@${SSH_SERVER} sh -c "mkdir ${REMOTE_DATADIR}; sudo mount /dev/longhorn/pvc-b123a625-2d1c-4c24-a6d9-0ccefdd1f4a6 ${REMOTE_DATADIR}"
# rsync -avzP --no-perms --no-owner --no-group -e "ssh -p2222" --rsync-path "sudo rsync" --delete-after data/storage/ ${SSH_USER}@${SSH_SERVER}:${REMOTE_DATADIR} ${@:2};
# ssh -p2222 ${SSH_USER}@${SSH_SERVER} "sudo umount /dev/longhorn/pvc-b123a625-2d1c-4c24-a6d9-0ccefdd1f4a6 ${REMOTE_DATADIR}"
# fi

# Cleanup
function finish {
  logInfo "\nCleanup on exit ..."
  kill $MONGODB_PORT_FORWARD_PID 2> /dev/null
  # kill $REDIS_PORT_FORWARD_PID 2> /dev/null
}
