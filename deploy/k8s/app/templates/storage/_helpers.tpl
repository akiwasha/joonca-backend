{{/*
Expand the name of the chart.
*/}}
{{- define "chart.storage.name" -}}
{{- $component := "storage" }}
{{- $name := default .Chart.Name .Values.nameOverride }}
{{- printf "%s-%s" $name $component | trunc 63 | trimSuffix "-" }}
{{- end }}
{{- define "chart.storage.component" -}}
{{- printf "storage" }}
{{- end }}

{{/*
Ingress
*/}}
{{- define "chart.storage.domain" -}}
{{- if .Values.ingress.domainPrefix }}
{{- printf "%s.%s" .Values.ingress.domainPrefix .Values.ingress.domain }}
{{- else }}
{{- .Values.ingress.domain }}
{{- end }}
{{- end }}

{{/*
Create a default fully qualified app name.
We truncate at 63 chars because some Kubernetes name fields are limited to this (by the DNS naming spec).
If release name contains chart name it will be used as a full name.
*/}}
{{- define "chart.storage.fullname" -}}
{{- $component := "storage" }}
{{- if .Values.fullnameOverride }}
{{- .Values.fullnameOverride | trunc 63 | trimSuffix "-" }}
{{- else }}
{{- $name := default .Chart.Name .Values.nameOverride }}
{{- if contains $name .Release.Name }}
{{- printf "%s-%s" .Release.Name $component | trunc 63 | trimSuffix "-" }}
{{- else }}
{{- printf "%s-%s-%s" .Release.Name $name $component | trunc 63 | trimSuffix "-" }}
{{- end }}
{{- end }}
{{- end }}

{{/*
Create chart name and version as used by the chart label.
*/}}
{{- define "chart.storage.chart" -}}
{{- printf "%s-%s" .Chart.Name .Chart.Version | replace "+" "_" | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Common labels
*/}}
{{- define "chart.storage.labels" -}}
helm.sh/chart: {{ include "chart.storage.chart" . }}
{{ include "chart.storage.selectorLabels" . }}
app.kubernetes.io/component: {{ include "chart.storage.component" . }}
{{- if .Chart.AppVersion }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
{{- end }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end }}

{{/*
Selector labels
*/}}
{{- define "chart.storage.selectorLabels" -}}
app.kubernetes.io/name: {{ include "chart.storage.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end }}

{{/*
Create the name of the service account to use
*/}}
{{- define "chart.storage.serviceAccountName" -}}
{{- if .Values.serviceAccount.create }}
{{- default (include "chart.storage.fullname" .) .Values.serviceAccount.name }}
{{- else }}
{{- default "default" .Values.serviceAccount.name }}
{{- end }}
{{- end }}
