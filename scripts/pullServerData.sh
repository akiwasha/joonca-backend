#!/bin/bash
# sudo ifconfig lo0 alias 172.16.123.1
# sudo ifconfig lo0 alias 172.17.0.1
# DOCKER_LOCAL_IP=172.16.123.1
MONGODB_BIND_HOST=127.0.0.1
MONGODB_BIND_PORT=47017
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

server=${argsServer:-"joonca.mgcrea.io"}
user=${argsUser:-"mgcrea"}
withData=${argsWithData:-"0"}
dockerContainer="joonca_mongo"

# Resolve remove containerIp
echo -e "\n> Opening SSH connection to remote server=\"${server}\" to resolve container=\"${dockerContainer}\" IP address ..."
docker inspect joonca_mongo | jq -r .[0].NetworkSettings.Networks.joonca_default.IPAddress
containerIp=$(ssh -p2222 ${user}@${server} sudo docker inspect joonca_mongo | jq -r .[0].NetworkSettings.Networks.joonca_default.IPAddress)
if [[ -z $containerIp ]]; then
  echo -e "\n> Did not resolve container=\"${dockerContainer}\" IP address!"
  exit 1;
fi

echo -e "\n> Opening SSH connection to remote server=\"${server}\" to forward container=\"${dockerContainer}\" ports ..."
ssh -p2222 ${user}@${server} -L${MONGODB_BIND_HOST}:${MONGODB_BIND_PORT}:${containerIp}:27017 "
  echo \"Connected to ${server}, sleeping for 20\";
  sleep 20;
  exit" &

dumpDirectory="/tmp/${server}_mongo"
echo -e "\n> Performing database dump to directory=\"${dumpDirectory}\" ..."
rm -rf "${dumpDirectory}/*"
docker run -it --rm -v /tmp:/tmp mongo:4 mongodump --host host.docker.internal --port ${MONGODB_BIND_PORT} --out ${dumpDirectory}
echo -e "\n> Performing database restore from directory=\"${dumpDirectory}\" ..."
docker run -it --rm -v /tmp:/tmp mongo:4 mongorestore --host ${MONGODB_TARGET_HOST} --port ${MONGODB_TARGET_PORT} --drop ${dumpDirectory}

if [[ $withData == "1" ]]; then
  dataDirectory="/srv/docker/joonca/volumes"
  echo -e "\n> Performing data rsync from directory=\"${dataDirectory}\" ..."
  rsync -avzP --no-perms --no-owner --no-group -e "ssh -p2222" --rsync-path "sudo rsync" ${user}@${server}:${dataDirectory}/storage data/ ${@:2};
fi
