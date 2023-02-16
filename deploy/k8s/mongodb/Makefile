ROOT_DIR:=$(shell dirname $(realpath $(lastword $(MAKEFILE_LIST))))
GITLAB_GROUP=joonca
GITLAB_PROJECT=joonca-backend
GITLAB_PROJECT_ID=2
KUBE_ENV?=staging
KUBE_CONTEXT?=$(GITLAB_GROUP)_$(GITLAB_PROJECT)_$(GITLAB_PROJECT_ID)
KUBE_NAMESPACE?=$(GITLAB_PROJECT)-$(GITLAB_PROJECT_ID)-$(KUBE_ENV)
RELEASE:=$(GITLAB_GROUP)-mongodb-$(KUBE_ENV)
REPO:="bitnami"
CHART:="mongodb"
CHART_VERSION:="9.2.5"
APP_VERSION:="4.4.1"

all: build

repo:
	helm repo add $(REPO) https://charts.bitnami.com/bitnami

version:
	@helm search repo $(REPO)/$(CHART)

versions:
	helm search repo $(REPO)/$(CHART) --versions

values:
	@helm show values $(REPO)/$(CHART) --version $(CHART_VERSION) > $(CHART)-values.default.yaml
	@cat $(CHART)-values.default.yaml

build:
	helm upgrade --install \
		$(RELEASE) \
		--namespace $(KUBE_NAMESPACE) \
		--values="$(ROOT_DIR)/values.yaml" \
		--values="$(ROOT_DIR)/values.$(KUBE_ENV).yaml" \
		--version $(CHART_VERSION) \
		--debug --dry-run \
		$(REPO)/$(CHART)

install:
	helm upgrade --install \
		$(RELEASE) \
		--namespace $(KUBE_NAMESPACE) \
		--values="$(ROOT_DIR)/values.yaml" \
		--values="$(ROOT_DIR)/values.$(KUBE_ENV).yaml" \
		--version $(CHART_VERSION) \
		$(REPO)/$(CHART)

uninstall:
	helm uninstall \
		$(RELEASE) \
		--namespace $(KUBE_NAMESPACE)

status:
	helm status \
		$(RELEASE) \
		--namespace $(KUBE_NAMESPACE)

watch:
	@nodemon -w . --ext "yaml,tpl" -x "make build 2>&1"

context:
	kubectl config set-cluster "$(KUBE_CONTEXT)" --server="${KUBE_URL}" --certificate-authority="${KUBE_CA_PEM_FILE}"
	kubectl config set-credentials "${CI_PROJECT_ID}" --token="${KUBE_TOKEN}"
	kubectl config set-context "$(KUBE_CONTEXT)" --cluster="$(KUBE_CONTEXT)" --user="${CI_PROJECT_ID}" --namespace="${KUBE_NAMESPACE}"
	kubectl config use-context "$(KUBE_CONTEXT)"

deploy: context repo
	helm upgrade --install \
		$(RELEASE) \
		--kube-context "$(KUBE_CONTEXT)" \
		--values="$(ROOT_DIR)/values.yaml" \
		--values="$(ROOT_DIR)/values.$(KUBE_ENV).yaml" \
		--version $(CHART_VERSION) \
		$(REPO)/$(CHART)

## debug

logs:
	kubetail \
		--selector app.kubernetes.io/instance=$(RELEASE)

forward:
	kubectl port-forward --namespace ${KUBE_NAMESPACE} ${RELEASE}-2 37017:27017
	# kubectl port-forward --namespace ${KUBE_NAMESPACE} svc/${RELEASE}-headless 37017:27017
