ROOT_DIR:=$(shell dirname $(realpath $(lastword $(MAKEFILE_LIST))))
GITLAB_GROUP=joonca
GITLAB_PROJECT=joonca-backend
GITLAB_PROJECT_ID=2
KUBE_ENV?=production
KUBE_CONTEXT?=$(GITLAB_GROUP)_$(GITLAB_PROJECT)_$(GITLAB_PROJECT_ID)
KUBE_NAMESPACE?=$(GITLAB_PROJECT)-$(GITLAB_PROJECT_ID)-$(KUBE_ENV)
RELEASE:="joonca-mgob-$(KUBE_ENV)"

all: build

version:
	@helm search repo $(REPO)/$(CHART)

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
	stern \
		--selector app.kubernetes.io/instance=$(RELEASE) \
		--namespace $(KUBE_NAMESPACE)
