ROOT_DIR:=$(shell dirname $(realpath $(lastword $(MAKEFILE_LIST))))
KUBE_CONTEXT?=kubernetes-admin@kubernetes
KUBE_ENV?=staging
RELEASE:="joonca-backend-$(KUBE_ENV)"
KUBE_NAMESPACE:=joonca-backend-6-$(KUBE_ENV)

all: build

build:
	helm upgrade --install \
		$(RELEASE) \
		--kube-context "$(KUBE_CONTEXT)" \
		--values="$(ROOT_DIR)/values.yaml" \
		--values="$(ROOT_DIR)/values.$(KUBE_ENV).yaml" \
		--debug --dry-run \
		.

install:
	helm upgrade --install \
		$(RELEASE) \
		--namespace $(KUBE_NAMESPACE) \
		--values="$(ROOT_DIR)/values.yaml" \
		--values="$(ROOT_DIR)/values.$(KUBE_ENV).yaml" \
		.

uninstall:
	helm uninstall \
		$(RELEASE) \
		--namespace $(KUBE_NAMESPACE)

context:
	kubectl config set-cluster "$(KUBE_CONTEXT)" --server="${KUBE_URL}" --certificate-authority="${KUBE_CA_PEM_FILE}"
	kubectl config set-credentials "${CI_PROJECT_ID}" --token="${KUBE_TOKEN}"
	kubectl config set-context "$(KUBE_CONTEXT)" --cluster="$(KUBE_CONTEXT)" --user="${CI_PROJECT_ID}" --namespace="${KUBE_NAMESPACE}"
	kubectl config use-context "$(KUBE_CONTEXT)"

deploy: context
	helm upgrade --install \
		$(RELEASE) \
		--kube-context "$(KUBE_CONTEXT)" \
		--values="$(ROOT_DIR)/values.yaml" \
		--values="$(ROOT_DIR)/values.$(KUBE_ENV).yaml" \
		.

# | kubectl apply -f -
secret:
	kubectl create secret \
		docker-registry docker-registry-gitlab \
		--docker-server="${CI_REGISTRY}" \
		--docker-username="${CI_REGISTRY_PULL_EMAIL}" \
		--docker-password="${CI_REGISTRY_PULL_PASSWORD}" \
		--docker-email="${CI_REGISTRY_PULL_EMAIL}" \
		--namespace ${KUBE_NAMESPACE} \
		--dry-run=client -o yaml
