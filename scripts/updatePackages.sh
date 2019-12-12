#!/bin/bash

set -e # terminate on first failure

command=${@:-""}

packages=$(
  find packages -maxdepth 1 -mindepth 1 -type d -print0 | xargs -0
)

for module in ${packages[@]}; do
  cd ${module}
  echo -e "\n🏛 $(basename $(pwd))"
  echo "$ ncu ${command}"
  ncu ${command}
  cd - > /dev/null
done
