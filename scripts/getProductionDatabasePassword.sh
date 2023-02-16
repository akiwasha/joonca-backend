#!/usr/bin/env bash

KUBERNETES_CONFIG=${KUBECONFIG:-.kube/config}
KUBERNETES_NAMESPACE=joonca-backend-2-production
KUBERNETES_SERVICE=joonca-mongodb-production-headless
KUBERNETES_RELEASE=joonca-mongodb-production

KUBECONFIG=${KUBERNETES_CONFIG} kubectl get secret  \
  --namespace ${KUBERNETES_NAMESPACE} \
  ${KUBERNETES_RELEASE} -o jsonpath="{.data.mongodb-root-password}" | base64 --decode
