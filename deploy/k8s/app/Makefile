# helm install joonca-frontend-production . --debug --dry-run
ENV:="production"
RELEASE:="joonca-backend-$(ENV)"

all: build

build:
	@helm install $(RELEASE) . --debug --dry-run

watch:
	@nodemon -w . --ext "yaml,tpl" -x "make build 2>&1 | head -n5"
