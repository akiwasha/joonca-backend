#!/usr/bin/env bash

KUBERNETES_CONFIG=${KUBECONFIG:-.kube/config}
KUBERNETES_NAMESPACE=joonca-backend-2-production

>&2 echo "Forwarding service=\"${KUBERNETES_SERVICE}\" from namespace=\"${KUBERNETES_NAMESPACE}\"..."
KUBECONFIG=${KUBERNETES_CONFIG} kubectl get pods \
  --namespace ${KUBERNETES_NAMESPACE} \
  --selector 'app.kubernetes.io/name in (joonca-backend-api, joonca-backend-storage, joonca-backend-queue)'
