#!/bin/sh

docker-compose exec mongo mongo joonca --eval 'db.dropDatabase()'