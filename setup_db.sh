#!/bin/bash

docker-compose -f docker-compose.dev.yml up -d db
sleep 5
docker exec -it db bash /setup_db.sh
docker-compose -f docker-compose.dev.yml up -d
