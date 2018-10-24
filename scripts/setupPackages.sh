#!/bin/bash
# @setup brew install moreutils jq

packages=$(
  find packages -maxdepth 1 -mindepth 1 -type d -print0 | xargs -0
)

"build": "babel --source-maps --extensions \".js\",\".ts\" --out-dir lib/ --ignore **/__tests__ src/",
    "typecheck": "tsc --pretty --noEmit",
    "test": "CI=true jest --runInBand --colors"

jqCmds=".scripts = {\
  \"build\": \"babel --source-maps --extensions .js,.ts --out-dir lib/ --ignore **/__tests__ src/\", \
  \"typecheck\": \"tsc --pretty --noEmit\", \
  \"test\": \"CI=true jest --runInBand --colors\" \
}"

#  | del(.devDependencies[\"mocha\"]) | .scripts[\"test\"] = \"NODE_ENV=test jest --runInBand --forceExit\""
# for dep in ${devDeps[@]}; do
#   jqCmds+=" | .devDependencies[\"${dep}\"] = \"file:../../node_modules/${dep}\""
# done
# jqCmds+=""

for module in ${packages[@]}; do
  cd ${module}
  echo "> $(basename $(pwd))"
  echo "$ jq -r \"${jqCmds}\" -i package.json"
  jq -r "${jqCmds}" package.json | sponge package.json
  echo "module.exports = require('./../../jest.config');" > jest.config.js
  mkdir test/
  echo "require('debug-utils').default();" > test/setup.ts
  cd - > /dev/null
done