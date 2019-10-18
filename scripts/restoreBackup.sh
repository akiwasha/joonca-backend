#!/bin/bash
MONGODB_TARGET_HOST=host.docker.internal
MONGODB_TARGET_PORT=27017

user=${argsUser:-"mgcrea"}
withData=${argsWithData:-"0"}
server=${argsServer:-"beta.joonca.com"}
service="mongodb"
dumpFile="$1"
dumpFileName=$(basename $dumpFile)

echo -e "\n> Performing database restore from file=\"${dumpFile}\" ..."
cp $dumpFile /tmp/$dumpFileName
docker run -it --rm -v /tmp:/tmp mongo:4 mongorestore \
  --host ${MONGODB_TARGET_HOST} --port ${MONGODB_TARGET_PORT} \
  --stopOnError --bypassDocumentValidation \
  --drop --gzip --archive=/tmp/${dumpFileName}
