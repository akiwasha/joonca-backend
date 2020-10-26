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


SSH_USER=${argsUser:-"mgcrea"}
SSH_SERVER=${argsServer:-"ns3173882"}
withData=${argsWithData:-"0"}
dumpDirectory="/tmp/${server}_mongo"

KUBE_NAMESPACE="joonca-backend-6-staging"
MONGODB_RELEASE="joonca-mongodb-staging"
export KUBECONFIG="/Users/olivier/Projects/k8s-configs/servers/barberine/config/admin.conf"
MONGODB_ROOT_PASSWORD=$(kubectl get secret --namespace ${KUBE_NAMESPACE} ${MONGODB_RELEASE} -o jsonpath="{.data.mongodb-root-password}" | base64 --decode)
KUBE_SERVICE="svc/${MONGODB_RELEASE}-headless"

REMOTE_DATADIR="/tmp/${KUBE_NAMESPACE}-datadir"

echo -e "\n> Setting up port-forwarding on server=\"${server}\" for service=\"${KUBE_SERVICE}\" on namespace=\"${KUBE_NAMESPACE}\" ..."
kubectl port-forward --namespace ${KUBE_NAMESPACE} ${KUBE_SERVICE} ${MONGODB_BIND_PORT}:27017 2> /dev/null &
FORWARD_PID=$!

# Cleanup
function finish {
  kill $FORWARD_PID
}
trap finish EXIT

# echo -e "\n> Performing database restore from directory=\"${dumpDirectory}\" ..."
# docker run -it --rm -v /tmp:/tmp mongo:4 mongorestore \
#   --nsInclude=joonca.* \
#   --host host.docker.internal --port ${MONGODB_BIND_PORT} \
#   --authenticationDatabase admin -u root -p ${MONGODB_ROOT_PASSWORD} \
#   --stopOnError --bypassDocumentValidation \
#   --drop ${dumpDirectory}


# if [[ $withData == "1" ]]; then
echo -e "\n> Performing data rsync from directory=\"${REMOTE_DATADIR}\" ..."
ssh -p2222 ${SSH_USER}@${SSH_SERVER} sh -c "mkdir ${REMOTE_DATADIR}; sudo mount /dev/longhorn/pvc-b123a625-2d1c-4c24-a6d9-0ccefdd1f4a6 ${REMOTE_DATADIR}"
rsync -avzP --no-perms --no-owner --no-group -e "ssh -p2222" --rsync-path "sudo rsync" --delete-after data/storage/ ${SSH_USER}@${SSH_SERVER}:${REMOTE_DATADIR} ${@:2};
ssh -p2222 ${SSH_USER}@${SSH_SERVER} "sudo umount /dev/longhorn/pvc-b123a625-2d1c-4c24-a6d9-0ccefdd1f4a6 ${REMOTE_DATADIR}"
# fi
