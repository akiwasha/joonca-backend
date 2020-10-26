#!/bin/bash
# sudo ifconfig lo0 alias 172.16.123.1
# sudo ifconfig lo0 alias 172.17.0.1
# DOCKER_LOCAL_IP=172.16.123.1
MONGODB_BIND_HOST=127.0.0.1
MONGODB_BIND_PORT=37017
MONGODB_TARGET_HOST=host.docker.internal
MONGODB_TARGET_PORT=27017


# Flags & options
while [ $# -ne 0 ]
do
  ARG="$1"
  shift # get rid of $1, we saved in ARG already
  case "$ARG" in
  --with-data)
    argsWithData="1"
    shift;;
  --server|-s)
    argsServer="$1"
    shift;;
  --user|-u)
    argsUser="$1"
    shift;;
  esac
done


user=${argsUser:-"mgcrea"}
withData=${argsWithData:-"0"}
server=${argsServer:-"joonca.com"}
service="mongodb"
dataDirectory="/var/lib/kube-storage/joonca/datadir-joonca-storage-0"
dumpDirectory="/tmp/${server}_mongo"

NAMESPACE="joonca-backend-6-staging"
MONGODB_RELEASE="joonca-mongodb-staging"

export KUBECONFIG="/Users/olivier/Projects/k8s-configs/servers/barberine/config/admin.conf"
MONGODB_ROOT_PASSWORD=$(kubectl get secret --namespace ${NAMESPACE} ${MONGODB_RELEASE} -o jsonpath="{.data.mongodb-root-password}" | base64 --decode)

echo $MONGODB_ROOT_PASSWORD;
exit;

echo -e "\n> Setting up port-forwarding on server=\"${server}\" for service=\"svc/mongodb\" on namespace=\"joonca\" ..."
kubectl port-forward --namespace ${NAMESPACE} svc/mongodb ${MONGODB_BIND_PORT}:27017 2> /dev/null &
FORWARD_PID=$!

echo -e "\n> Performing database dump to directory=\"${dumpDirectory}\" ..."
rm -rf "${dumpDirectory}/*"
docker run -it --rm -v /tmp:/tmp mongo:4 mongodump \
  --host host.docker.internal --port ${MONGODB_BIND_PORT} \
  --authenticationDatabase admin -u root -p ${MONGODB_ROOT_PASSWORD} \
  --out ${dumpDirectory}
  # --readPreference 'secondary'

if [[ $? != "0" ]]; then
  exit $?
fi

echo -e "\n> Performing database restore from directory=\"${dumpDirectory}\" ..."
docker run -it --rm -v /tmp:/tmp mongo:4 mongorestore \
  --host ${MONGODB_TARGET_HOST} --port ${MONGODB_TARGET_PORT} \
  --stopOnError --bypassDocumentValidation \
  --drop ${dumpDirectory}

# if [[ $withData == "1" ]]; then
echo -e "\n> Performing data rsync from directory=\"${dataDirectory}\" ..."
rsync -avzP --no-perms --no-owner --no-group -e "ssh -p2222" --rsync-path "sudo rsync" --delete-after ${user}@${server}:${dataDirectory}/ data/storage ${@:2};
# fi

# Cleanup
function finish {
  kill $FORWARD_PID
}
trap finish EXIT
