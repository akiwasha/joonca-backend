# Joonca Backend

[![pipeline status](https://gitlab.mgcrea.io/joonca/joonca-backend/badges/master/pipeline.svg)](https://gitlab.mgcrea.io/joonca/joonca-backend/commits/master)
[![coverage report](https://gitlab.mgcrea.io/joonca/joonca-backend/badges/master/coverage.svg)](https://gitlab.mgcrea.io/joonca/joonca-backend/commits/master)

## Information

This project is the [Node.js](https://nodejs.org/en/), [express](https://expressjs.com/)-based backend for the [Joonca project](https://gitlab.mgcrea.io/joonca).

## Contribution

This project uses [prettier](https://prettier.io/) to enforce coherent code styling.

## Documentation

- [changelog](https://gitlab.mgcrea.io/joonca/joonca-backend/wikis/changelog)

### Tips

Find completed jobs with a 0 return status:

```bash
$ cat bridge-ivalis_orders-completed-dump.json | jq -c '.[] | select(.returnvalue.ok==0) | .data.recordId' | sort -nr | uniq
"a0K1p00000b9dHGEAY"
"a0K1p00000aoQVtEAM"
"a0K1p00000aoLdMEAU"
```

### MongoDB

#### Create production backup

First forward the production database port locally

```sh
bash scripts/forwardProductionDatabase.sh
```

```sh
bash scripts/createProductionBackup.sh
```

#### Restore production backup locally

```sh
bash scripts/restoreBackup.sh --production
```

### Pics

https://www.freepik.com/stories
https://emojipedia.org/apple/

## Authors

**Olivier Louvignes**

- https://mgcrea.io
- https://github.com/mgcrea
