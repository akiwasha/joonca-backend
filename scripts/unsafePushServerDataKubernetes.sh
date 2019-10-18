#!/bin/bash
# sudo ifconfig lo0 alias 172.16.123.1
# sudo ifconfig lo0 alias 172.17.0.1
# DOCKER_LOCAL_IP=172.16.123.1
MONGODB_BIND_HOST=127.0.0.1
MONGODB_BIND_PORT=47017
MONGODB_TARGET_HOST=host.docker.internal
MONGODB_TARGET_PORT=27017

exit 1;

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
server=${argsServer:-"local.joonca.com"}
service="mongodb"
dataDirectory="/var/lib/kube-storage/joonca/datadir-joonca-storage-0"
dumpDirectory="/tmp/${server}_mongo"

export KUBECONFIG="/Users/olivier/Developer/kubernetes/servers/fr-23d5/config/admin.conf"
MONGODB_ROOT_PASSWORD=$(kubectl get secret --namespace joonca mongodb -o jsonpath="{.data.mongodb-root-password}" | base64 --decode)

echo -e "\n> Performing database dump to directory=\"${dumpDirectory}\" ..."
docker run -it --rm -v /tmp:/tmp mongo:4 mongodump \
  --host ${MONGODB_TARGET_HOST} --port ${MONGODB_TARGET_PORT} --db joonca  \
  --authenticationDatabase admin -u root -p ${MONGODB_ROOT_PASSWORD} \
  --out ${dumpDirectory}


if [[ $? != "0" ]]; then
  kill $FORWARD_PID
  exit $?
fi

echo -e "\n> Setting up port-forwarding on server=\"${server}\" for service=\"svc/mongodb\" on namespace=\"joonca\" ..."
kubectl port-forward --namespace joonca svc/mongodb ${MONGODB_BIND_PORT}:27017 2> /dev/null &
FORWARD_PID=$!

echo -e "\n> Performing database restore from directory=\"${dumpDirectory}\" ..."
docker run -it --rm -v /tmp:/tmp mongo:4 mongorestore \
  --host ${MONGODB_TARGET_HOST} --port ${MONGODB_BIND_PORT} \
  --authenticationDatabase admin -u root -p ${MONGODB_ROOT_PASSWORD} \
  --stopOnError --bypassDocumentValidation \
  --drop ${dumpDirectory}

# if [[ $withData == "1" ]]; then
# echo -e "\n> Performing data rsync from directory=\"${dataDirectory}\" ..."
# rsync -avzP --no-perms --no-owner --no-group -e "ssh -p2222" --rsync-path "sudo rsync" --delete-after ${user}@${server}:${dataDirectory}/ data/storage ${@:2};
# fi

# Cleanup
kill $FORWARD_PID
