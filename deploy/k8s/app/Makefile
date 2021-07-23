ROOT_DIR:=$(shell dirname $(realpath $(lastword $(MAKEFILE_LIST))))
GITLAB_GROUP=joonca
GITLAB_PROJECT=joonca-backend
GITLAB_PROJECT_ID=2
KUBE_ENV?=staging
KUBE_CONTEXT?=$(GITLAB_GROUP)_$(GITLAB_PROJECT)_$(GITLAB_PROJECT_ID)
KUBE_NAMESPACE?=$(GITLAB_PROJECT)-$(GITLAB_PROJECT_ID)-$(KUBE_ENV)
RELEASE:="$(GITLAB_PROJECT)-$(KUBE_ENV)"

CI_REGISTRY=registry.barberine.fr
CI_REGISTRY_PULL_EMAIL=olivier@mgcrea.io
CI_REGISTRY_PULL_PASSWORD=4eyh_3Gobc7sTX4Y7xoW

all: build

build:
	helm upgrade --install \
		$(RELEASE) \
		--namespace $(KUBE_NAMESPACE) \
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
	$(eval KUBE_CURRENT_CONTEXT=$(shell sh -c "kubectl config current-context"))
	@kubectl config set-context $(KUBE_CURRENT_CONTEXT) \
		--namespace $(KUBE_NAMESPACE)

logs:
	kubetail \
		--selector app.kubernetes.io/instance=$(RELEASE) \
		--namespace $(KUBE_NAMESPACE) \
		--since 1m

## CI

ci_context:
	kubectl config set-cluster "$(KUBE_CONTEXT)" --server="${KUBE_URL}" --certificate-authority="${KUBE_CA_PEM_FILE}"
	kubectl config set-credentials "${CI_PROJECT_ID}" --token="${KUBE_TOKEN}"
	kubectl config set-context "$(KUBE_CONTEXT)" --cluster="$(KUBE_CONTEXT)" --user="${CI_PROJECT_ID}" --namespace="${KUBE_NAMESPACE}"
	kubectl config use-context "$(KUBE_CONTEXT)"

deploy: ci_context
	helm upgrade --install \
		$(RELEASE) \
		--kube-context "$(KUBE_CONTEXT)" \
		--values="$(ROOT_DIR)/values.yaml" \
		--values="$(ROOT_DIR)/values.$(KUBE_ENV).yaml" \
		.

secret:
	kubectl create secret \
		docker-registry docker-registry-gitlab \
		--docker-server="${CI_REGISTRY}" \
		--docker-username="${CI_REGISTRY_PULL_EMAIL}" \
		--docker-password="${CI_REGISTRY_PULL_PASSWORD}" \
		--docker-email="${CI_REGISTRY_PULL_EMAIL}" \
		--namespace ${KUBE_NAMESPACE} \
		--dry-run=client -o yaml \
		| kubectl apply -f -
