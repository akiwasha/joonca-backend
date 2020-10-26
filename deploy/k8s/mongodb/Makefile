ROOT_DIR:=$(shell dirname $(realpath $(lastword $(MAKEFILE_LIST))))
KUBE_CONTEXT?=kubernetes-admin@kubernetes
KUBE_ENV?=staging
KUBE_NAMESPACE?=joonca-backend-6-$(KUBE_ENV)
RELEASE:="joonca-mongodb-$(KUBE_ENV)"
REPO:="bitnami"
CHART:="mongodb"
CHART_VERSION:="9.2.5"
APP_VERSION:="4.4.1"

all: build

repo:
	helm repo add $(REPO) https://charts.bitnami.com/bitnami

version:
	helm search repo $(REPO)/$(CHART)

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
