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
  echo -e "module.exports = {\n  ...require('../../jest.base.config.js')\n};" > jest.config.js
  echo -e "module.exports = {\n  ...require('../../babel.config.js')\n};" > babel.config.js; rm .babelrc
  mkdir test/; echo "import './../../../test/setup';" > test/setup.ts; echo "import './../../../test/framework';" > test/framework.ts
  cd - > /dev/null
done

