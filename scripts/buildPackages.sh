#!/bin/bash

packages=$(
  find packages -maxdepth 1 -mindepth 1 -type d -print0 | xargs -0
)

for module in ${packages[@]}; do
  cd ${module}
  echo "> $(basename $(pwd))"
  echo "$ yarn build"
  yarn build
  cd - > /dev/null
done