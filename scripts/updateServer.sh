#!/bin/bash

ssh -p2222 mgcrea@api.joonca.mgcrea.io "cd /srv/docker/joonca; sudo docker pull registry.mgcrea.io/joonca/joonca-backend:master; sudo docker-compose up -d"
# dkc exec mongo mongo joonca --eval 'db.dropDatabase()'
