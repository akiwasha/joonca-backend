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
export KUBECONFIG="/Users/olivier/Projects/k8s-configs/servers/barberine/config/admin.conf"

## MongoDB

MONGODB_DOCKER_IMAGE=mongo:4
MONGODB_HELM_RELEASE="joonca-mongodb-${KUBE_ENV}"
MONGODB_ROOT_PASSWORD=$(kubectl get secret --namespace ${KUBE_NAMESPACE} ${MONGODB_HELM_RELEASE} -o jsonpath="{.data.mongodb-root-password}" | base64 --decode)
MONGODB_DUMP_DIRECTORY=/tmp/joonca_mongodb
MONGODB_DEFAULT_PORT=27017
MONGODB_BACKUP_PORT=27017
MONGODB_RESTORE_PORT=27017
MONGODB_KUBE_SERVICE=${MONGODB_HELM_RELEASE}-headless
MONGODB_KUBE_POD=${MONGODB_HELM_RELEASE}-0

logInfo "\n> Performing mongodb database dump to directory=\"${MONGODB_DUMP_DIRECTORY}\" ..."
rm -rf "${MONGODB_DUMP_DIRECTORY}"
mkdir -p "${MONGODB_DUMP_DIRECTORY}" 2> /dev/null
docker run -it --rm --volume "${MONGODB_DUMP_DIRECTORY}:${MONGODB_DUMP_DIRECTORY}" ${MONGODB_DOCKER_IMAGE} \
  mongodump \
  --host ${DOCKER_LOCALHOST} --port ${MONGODB_BACKUP_PORT} \
  --out ${MONGODB_DUMP_DIRECTORY}
  # --readPreference 'secondary' \
[[ $? != "0" ]] && { logError "mongodb dump failed!"; exit $?; }


logInfo "\nAll good!"
