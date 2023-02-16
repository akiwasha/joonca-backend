#!/usr/bin/env bash

KUBERNETES_CONFIG=${KUBECONFIG:-.kube/config}
KUBERNETES_NAMESPACE=joonca-backend-2-production
KUBERNETES_SERVICE=joonca-mongodb-production-headless
MONGODB_DEFAULT_PORT=27017
MONGODB_FORWARD_PORT=47017

>&2 echo "Forwarding service=\"${KUBERNETES_SERVICE}\" from namespace=\"${KUBERNETES_NAMESPACE}\"..."
KUBECONFIG=${KUBERNETES_CONFIG} kubectl port-forward \
  --namespace ${KUBERNETES_NAMESPACE} \
  svc/${KUBERNETES_SERVICE} ${MONGODB_FORWARD_PORT}:${MONGODB_DEFAULT_PORT}
