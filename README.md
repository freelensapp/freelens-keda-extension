# @freelensapp/keda-extension

[![Home](https://img.shields.io/badge/%F0%9F%8F%A0-freelens.app-02a7a0)](https://freelens.app)
[![GitHub](https://img.shields.io/github/stars/freelensapp/freelens-keda-extension?style=flat&label=GitHub%20%E2%AD%90)](https://github.com/freelensapp/freelens-keda-extension)
[![Release](https://img.shields.io/github/v/release/freelensapp/freelens-keda-extension?display_name=tag&sort=semver)](https://github.com/freelensapp/freelens-keda-extension/releases)
[![npm](https://img.shields.io/npm/v/@freelensapp/keda-extension.svg)](https://www.npmjs.com/package/@freelensapp/keda-extension)
[![Unit tests](https://github.com/freelensapp/freelens-keda-extension/actions/workflows/unit-tests.yaml/badge.svg?branch=main)](https://github.com/freelensapp/freelens-keda-extension/actions/workflows/unit-tests.yaml)
[![Integration tests](https://github.com/freelensapp/freelens-keda-extension/actions/workflows/integration-tests.yaml/badge.svg?branch=main)](https://github.com/freelensapp/freelens-keda-extension/actions/workflows/integration-tests.yaml)
[![Trunk Check](https://github.com/freelensapp/freelens-keda-extension/actions/workflows/trunk-check.yaml/badge.svg?branch=main)](https://github.com/freelensapp/freelens-keda-extension/actions/workflows/trunk-check.yaml)

## Overview

[Freelens](https://freelens.app) extension for [KEDA](https://keda.sh), the
Kubernetes Event-driven Autoscaling, which scales a workload on the events and
the metrics of the systems it reads from, down to zero and back up.

The extension lives in the cluster sidebar under **KEDA**: **Scaled Objects**,
**Scaled Jobs**, **Trigger Authentications**, **Cluster Trigger
Authentications**, **Cloud Event Sources** and **Cluster Cloud Event Sources**,
with the columns of `kubectl get`. Each kind has a details panel, next to the
printer columns, the conditions and the events that Freelens shows for any
custom resource: for a ScaledObject or a ScaledJob, its triggers, with the
current value of each trigger of a ScaledObject, and the objects it ties
together, with their state; for an authentication, where each parameter comes
from; for an event source, where its events go and which types it sends. The
menu of a ScaledObject or a ScaledJob pauses or resumes its autoscaling, and
for a ScaledObject it asks for the replicas to keep.

[Video Demo](https://github.com/user-attachments/assets/b3992002-192a-4908-91be-5ce3b059f5ee)

## Example screens

<!-- biome-ignore format: GitHub drops a srcset that is broken over lines -->
<picture>
  <source
    media="(prefers-color-scheme: dark)"
    srcset="https://raw.githubusercontent.com/freelensapp/freelens-keda-extension/main/assets/screenshots/scaled-objects-dark.png"
  >
  <source
    media="(prefers-color-scheme: light)"
    srcset="https://raw.githubusercontent.com/freelensapp/freelens-keda-extension/main/assets/screenshots/scaled-objects.png"
  >
  <img
    alt="The Scaled Objects of a cluster, with their scale target, replica range, triggers and status"
    src="assets/screenshots/scaled-objects.png"
  >
</picture>

The Scaled Objects page: what each one scales, between how many replicas and on
which triggers. Status sums up its conditions, so a paused or a failing object
stands out.

<!-- biome-ignore format: GitHub drops a srcset that is broken over lines -->
<picture>
  <source
    media="(prefers-color-scheme: dark)"
    srcset="https://raw.githubusercontent.com/freelensapp/freelens-keda-extension/main/assets/screenshots/scaled-object-details-dark.png"
  >
  <source
    media="(prefers-color-scheme: light)"
    srcset="https://raw.githubusercontent.com/freelensapp/freelens-keda-extension/main/assets/screenshots/scaled-object-details.png"
  >
  <img
    alt="The details of a ScaledObject: its triggers, one with its current value, and the workload and the HorizontalPodAutoscaler it ties together, with their replicas"
    src="assets/screenshots/scaled-object-details.png"
  >
</picture>

The details of a ScaledObject: the settings of each trigger, with the current
value KEDA reads from an external one, and under Related Objects the workload it
scales and its HorizontalPodAutoscaler, each with a link and its replicas.

<!-- biome-ignore format: GitHub drops a srcset that is broken over lines -->
<picture>
  <source
    media="(prefers-color-scheme: dark)"
    srcset="https://raw.githubusercontent.com/freelensapp/freelens-keda-extension/main/assets/screenshots/trigger-authentication-details-dark.png"
  >
  <source
    media="(prefers-color-scheme: light)"
    srcset="https://raw.githubusercontent.com/freelensapp/freelens-keda-extension/main/assets/screenshots/trigger-authentication-details.png"
  >
  <img
    alt="The details of a TriggerAuthentication: each parameter with where its value comes from, and the objects that use it"
    src="assets/screenshots/trigger-authentication-details.png"
  >
</picture>

The details of a TriggerAuthentication: which Secret, ConfigMap or variable each
parameter comes from, and the objects that use it. No value of a Secret is
shown.

## Authors

- [Nídio Dolfini](https://github.com/nidiodolfini) created this extension,
  ported it to the extension API of Freelens 2, and maintains it.
- [Roberto Bandini](https://github.com/robertobandini) reviewed it and brought
  it into the organization, with its integration tests.

## Requirements

- Freelens 2.2.0 or a later 2.x (extension API v2). Freelens 2.1 needs version
  2.1.0 of the extension, Freelens 2.0 version 2.0.2, and Freelens 1.x a 1.x
  version, `freelens-keda-extension` 1.0.3, which is no longer maintained.
- KEDA 2.x. The extension follows KEDA 2.21, and an older 2.x serves fewer of
  the kinds: see [Supported APIs](#supported-apis). Pausing a ScaledObject
  needs KEDA 2.7, or 2.12 to keep the current replicas without a number, and
  pausing a ScaledJob needs KEDA 2.11.

## Supported APIs

| Group              | API Version | Kind                           | KEDA          | Shown in                        |
| ------------------ | ----------- | ------------------------------ | ------------- | ------------------------------- |
| `keda.sh`          | v1alpha1    | `ScaledObject`                 | 2.0 or later  | Scaled Objects                  |
| `keda.sh`          | v1alpha1    | `ScaledJob`                    | 2.0 or later  | Scaled Jobs                     |
| `keda.sh`          | v1alpha1    | `TriggerAuthentication`        | 2.0 or later  | Trigger Authentications         |
| `keda.sh`          | v1alpha1    | `ClusterTriggerAuthentication` | 2.1 or later  | Cluster Trigger Authentications |
| `eventing.keda.sh` | v1alpha1    | `CloudEventSource`             | 2.13 or later | Cloud Event Sources             |
| `eventing.keda.sh` | v1alpha1    | `ClusterCloudEventSource`      | 2.16 or later | Cluster Cloud Event Sources     |

When the cluster does not serve a kind, its page says so. While the extension
is enabled, the six kinds are left out of the Custom Resources tree of the
cluster sidebar, so each of them is listed once, under KEDA.

## Permissions

The pages list and watch the six kinds. The menu items of a ScaledObject or a
ScaledJob patch its annotations, so they need `patch` on
`scaledobjects` or `scaledjobs` in its namespace; without it, Freelens shows
the error of the patch. Nothing else writes to the cluster.

The Related Objects of a ScaledObject or a ScaledJob look up, by name, the
objects it refers to in its namespace, which needs `list` on their kinds: the
scale target, the HorizontalPodAutoscaler, the TriggerAuthentications and the
Secrets, ConfigMaps and ServiceAccounts they read, and the Jobs of a ScaledJob.
An object of a kind the user may not list keeps its row, with no state.

Pause Autoscaling of a ScaledObject reads its current replicas from the
HorizontalPodAutoscaler, which needs `get` on `horizontalpodautoscalers` in its
namespace. Without it, the replicas in the dialog start empty.

The details of a ScaledObject read the current value of its triggers from the
external metrics API, which needs `get` on `external.metrics.k8s.io` in its
namespace. Without it, the triggers show as they are, with no current value.

## Install

Open Freelens and go to Extensions (`ctrl`+`shift`+`E` or
`cmd`+`shift`+`E`). The field at the top takes a package name, the URL of a
tarball, or the path to a tarball or a directory.

### From the registry

Enter `@freelensapp/keda-extension` and press Install.

Alternatively, open the following URL in the browser to install directly:

[freelens://app/extensions/install/%40freelensapp%2Fkeda-extension](freelens://app/extensions/install/%40freelensapp%2Fkeda-extension)

### From a release tarball

Each [release](https://github.com/freelensapp/freelens-keda-extension/releases)
has the extension as `freelensapp-keda-extension-<version>.tgz`, with its
checksum in `freelensapp-keda-extension-<version>.tgz.sha256`. Use a release
whose major version matches your Freelens version.

- Enter the URL of the `.tgz` asset and press Install. Freelens downloads the
  `.tgz.sha256` next to it and checks the tarball against it.
- Or download both files into one directory and enter the path to the `.tgz`,
  or drop the `.tgz` on the Freelens window. Freelens checks it against the
  `.tgz.sha256` next to it.

### From a directory

Build the extension (see below), then enter the path to your checkout, the
directory with `package.json`, and press Install. Freelens runs the extension
from that directory, from the files in `dist/`, and lists it as unverified.
This is how you work on the extension: see
[Development loop](#development-loop).

## Getting started

The objects in `examples/keda/` show every view on a cluster with KEDA
installed:

```sh
kubectl apply -f examples/keda/deployments.yaml
kubectl apply -f examples/keda/triggerauthentication.yaml
kubectl apply -f examples/keda/clustertriggerauthentication.yaml
kubectl apply -f examples/keda/scaledobject-cpu.yaml
kubectl apply -f examples/keda/scaledobject-cron.yaml
kubectl apply -f examples/keda/scaledjob.yaml
kubectl apply -f examples/keda/cloudeventsource.yaml
kubectl apply -f examples/keda/clustercloudeventsource.yaml
```

| File                                | Objects                                                                                                                                                      |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `deployments.yaml`                  | the Deployments `example-app` and `example-cron`, of the pause image; KEDA accepts one ScaledObject per workload, so each ScaledObject scales one of its own |
| `triggerauthentication.yaml`        | the Secret `example-credentials` and the TriggerAuthentication `example-auth`, which passes its `token`                                                      |
| `clustertriggerauthentication.yaml` | the ClusterTriggerAuthentication `example-cluster-auth`, which passes the variable `TZ` of the scale target's container                                      |
| `scaledobject-cpu.yaml`             | `example-app-cpu`, which keeps `example-app` between 1 and 5 replicas following CPU utilization at 50% (the HPA reads the CPU from metrics-server)           |
| `scaledobject-cron.yaml`            | `example-cron`, which wakes one replica of `example-cron` between 00:30 and 00:45 (America/Sao_Paulo), with `example-cluster-auth`                           |
| `scaledjob.yaml`                    | `example-job`, which runs one Job at a time in the first ten minutes of every hour, with `example-auth`                                                      |
| `cloudeventsource.yaml`             | `example-events`, which sends the `ready` and `failed` events of ScaledObjects to an HTTP endpoint where no receiver listens                                 |
| `clustercloudeventsource.yaml`      | `example-cluster-events`, the cluster-scoped kind, which sends every event there but one excluded type                                                       |

But for metrics-server, which the CPU example reads, the examples need no
outside system. The cron scaler takes no credentials: the authentications of the
cron triggers are there for the links between the objects.

The two event sources reach further than their own objects: the controller of
KEDA 2.21 sends every active one the events of the objects of every namespace,
whatever the namespace of a CloudEventSource, so apply them only on a cluster
where that is fine. With no receiver at their address, the controller marks them
as not active after the first send that fails.

Open the cluster in Freelens. The KEDA pages list the objects; the details of a
ScaledObject or a ScaledJob show its triggers, and Freelens lists its events
below them as the controller reconciles it. The details of `example-auth` link
to its Secret and to `example-job`. Then open the menu of a ScaledObject and
choose **Pause Autoscaling**: it asks for the replicas to keep, and the Status
column turns to `Paused` once the controller applies the annotation.
**Resume Autoscaling** brings the autoscaling back.

## Features

### Lists

- **Scaled Objects** (`so`): Name, Namespace, Scale Target, Min, Max, Triggers,
  Status, Ready, Active, Fallback and Age, after `kubectl get so`. The scale
  target reads `kind/name`, such as `Deployment/example-app`, before and after
  the controller has resolved it.
- **Scaled Jobs** (`sj`): Name, Namespace, Min, Max, Triggers, Status, Ready,
  Active and Age, from `kubectl get sj`.
- **Trigger Authentications** (`ta`): Name, Namespace, Pod Identity, Secret,
  Env, Vault Address, the Scaled Objects and Scaled Jobs that use it, and Age,
  from `kubectl get ta -o wide`.
- **Cluster Trigger Authentications** (`cta`): the same without Namespace, with
  the File Path, from `kubectl get cta -o wide`.
- **Cloud Event Sources**: Name, Namespace, Destination, Active and Age: the
  columns of `kubectl get cloudeventsource`, with the HTTP endpoint or the
  Azure Event Grid topic the events go to.
- **Cluster Cloud Event Sources**: the same without Namespace.

Status sums up the conditions of a ScaledObject or a ScaledJob in one badge:
`Paused`, `Fallback`, `Active` or `Ready`, or, when the object is not ready, the
reason of the controller, such as `ScaledObjectCheckFailed`. Every list has a
column menu, which hides and shows columns and keeps the choice per list.
So that a list fits a narrow window, some columns start hidden: Ready, Active
and Fallback, which Status sums up, and the objects that use an
authentication, which `kubectl get` shows with `-o wide` only.

### Details

Each kind has a details panel in the drawer, next to what Freelens shows for
any custom resource: the printer columns of its CRD, its conditions and its
events. A printer column whose value the panel shows is left out, and the
status of a condition is a badge: green or red for Ready and Active, and for
Fallback and Paused, which are False while all is well, a color only when they
are True.

- **ScaledObject**: the polling interval, the cooldown period, the idle replica
  count, the initial cooldown period, the `advanced` options (restore to
  original, scaling modifiers), the fallback replicas and the health of each
  metric it counts, the external metric names, the original replica count and
  the last active time.
- **ScaledJob**: the containers and the limits of the Jobs it creates, the
  polling interval, the history limits, the rollout and scaling strategies, the
  external metric names and the last active time.
- **Related Objects**, for both: one table of what the object ties together,
  each with a link and its state. For a ScaledObject, the workload it scales
  with its ready and desired replicas, and the HorizontalPodAutoscaler the
  controller created for it with its current and desired replicas; for a
  ScaledJob, its Jobs, counted by state, and the newest ten. Then each trigger
  that has one with its TriggerAuthentication or ClusterTriggerAuthentication,
  and under it where each of its parameters comes from: a key of a Secret or a
  ConfigMap, a variable of the workload, a path in a vault. A red mark shows
  what is missing: a scale target, an authentication, a Secret or a ConfigMap
  that does not exist, a key that is not in it, a variable the container does
  not define, a Job that failed. The HorizontalPodAutoscaler of a paused object
  is not marked: the controller removes it. The table is read when the details
  open and again when the object changes.
- **Trigger Details**, for both: one section per scaler, with its type and its
  name over a table of its metric type, its metadata and a link to its
  TriggerAuthentication or ClusterTriggerAuthentication. For a ScaledObject, the
  table starts with the **Current Value** of the trigger, the value KEDA reads
  from the scaler, as a plain number, next to the target its metadata sets
  (`threshold`, `value` and so on). It comes from the external metrics API that
  KEDA serves in every installation, with no Prometheus or other system, and is
  read again at the polling interval of the object while the details stay open.
  The cpu and memory triggers are resource metrics, and the triggers of a
  ScaledJob are not served there, so they have none.
- **TriggerAuthentication** and **ClusterTriggerAuthentication**: every
  parameter the scalers get, with where its value comes from (a Secret, a
  ConfigMap, an environment variable, HashiCorp Vault, Azure Key Vault, GCP
  Secret Manager, AWS Secrets Manager or a service account token), the provider
  and the settings of pod identity, the file path, the settings of Vault, the
  cloud secret managers, OAuth2 and Azure service principals, and the
  ScaledObjects and ScaledJobs that use it. For a TriggerAuthentication, those
  and the Secrets, ConfigMaps and service accounts it names are links.
- **CloudEventSource** and **ClusterCloudEventSource**: the destination of the
  events, an HTTP endpoint or an Azure Event Grid topic, a link to the
  authentication of the destination, the cluster name the events carry, and
  the event types that are included or excluded.

### Write actions

The menus of a ScaledObject and a ScaledJob write the annotations the
controller reads, the same as `kubectl annotate`:

- **Pause Autoscaling** asks first. For a ScaledObject it asks for the number
  of replicas to keep, with the current ones filled in, and sets
  `autoscaling.keda.sh/paused-replicas` to it, which scales the target to that
  number and keeps it there; `0` scales it down to zero (KEDA 2.7 or later).
  Left empty, it sets `autoscaling.keda.sh/paused` to `true`, which keeps the
  target at its current replicas (KEDA 2.12 or later). For a ScaledJob, which
  has no replicas to keep, it sets `autoscaling.keda.sh/paused` to `true`,
  which stops it from creating Jobs (KEDA 2.11 or later).
- **Resume Autoscaling** removes both annotations, and the controller scales
  the target again. It is the only item while the object is paused.

## Limits

- **`v1alpha1` only.** It is the only version KEDA 2.x serves, of `keda.sh` and
  of `eventing.keda.sh`.
- **No forms.** The extension creates no object and edits no field besides the
  pause annotations; the editor of Freelens, or `kubectl`, does the rest.
- **Names only for a ClusterTriggerAuthentication.** Its Secrets and ConfigMaps
  are in the namespace of the KEDA operator, and the objects that use it in any
  namespace. The object says neither, so its panel shows their names without a
  link.

## Build from the source

### Prerequisites

Use [NVM](https://github.com/nvm-sh/nvm),
[mise-en-place](https://mise.jdx.dev/), or
[windows-nvm](https://github.com/coreybutler/nvm-windows) to install the
Node.js version in `.nvmrc`.

From the root of this repository:

```sh
nvm install
# or
mise install
# or
winget install CoreyButler.NVMforWindows
nvm install "$(cat .nvmrc)"
nvm use "$(cat .nvmrc)"
```

Install pnpm. `mise install` above already did, otherwise use any other
installer:

```sh
curl -fsSL https://get.pnpm.io/install.sh | sh -
# or
brew install pnpm
# or
winget install pnpm.pnpm
# or
npm install -g pnpm
```

Any recent pnpm works: in this repository it switches itself to the version
of `packageManager` in `package.json`.

### Build extension

```sh
pnpm install
pnpm build
```

The extension is built into `dist/`. To pack it into a tarball:

```sh
pnpm pack
```

One script to bump the prerelease version, build and pack the extension for
testing:

```sh
pnpm pack:dev
```

The tarball is placed in the current directory. Install it as described in
[From a release tarball](#from-a-release-tarball).

### Development loop

Install the extension from your checkout once, as described in
[From a directory](#from-a-directory), then run:

```sh
pnpm dev
```

It rebuilds the extension whenever a source file changes, and Freelens
reloads the extension after each rebuild, without a restart and without
packing. Stop it with `ctrl`+`C`.

Neither `pnpm build` nor `pnpm dev` type-checks; run `pnpm type:check` for
that. A change to `main` or `renderer` in `package.json` needs Freelens
restarted once.

To check the extension in Freelens with an AI agent, see "Checking the
Extension in Freelens Dev" in [AGENTS.md](AGENTS.md).

### Check the code

```sh
pnpm type:check
pnpm test:unit
pnpm lint:check
pnpm knip:check
```

and, for the formats that Biome does not cover:

```sh
pnpm trunk:check
```

### Integration tests

The integration tests drive Freelens dev, started from a
[freelensapp/freelens](https://github.com/freelensapp/freelens) checkout,
against a [kind](https://kind.sigs.k8s.io/) cluster. In the Freelens checkout:

```sh
pnpm dev
```

Freelens dev lists no cluster until a kubeconfig is added in Preferences >
Kubernetes > Kubeconfig Syncs. Add one with the kind cluster, for example:

```sh
kubectl config view --minify --flatten --context kind-kind > ~/kind-kind.kubeconfig
```

Then, with the kind cluster running, in the extension repository:

```sh
pnpm build
pnpm test:integration
```

The tests install the checkout in place, replacing any other installation of
the extension in Freelens dev. They apply the CRDs of the six kinds from the
sources of a KEDA release, without the controller, and delete them at the end,
and with them every KEDA object on the cluster, so use a kind cluster with
nothing worth keeping. Without Freelens dev or the cluster the tests are
skipped.

Optional variables:

- `TEST_KIND_CLUSTER_NAME`: the kind cluster, `kind` by default, used
  through the context `kind-<name>`.
- `TEST_KEDA_VERSION`: the KEDA release of the CRDs, `v2.21.0` by default.
- `FREELENS_CDP_URL`: the CDP endpoint of Freelens dev,
  `http://127.0.0.1:9223` by default.
- `FREELENS_MAIN_LOG`: a log of the main process to check for errors, such
  as its `lens.log`. Without it only the renderer's errors are checked.

## License

Copyright (c) 2025-2026 Freelens Authors.

[MIT License](https://opensource.org/licenses/MIT)

The sidebar icon is drawn from the KEDA logo (Apache-2.0): its Kubernetes-style
heptagon and the lightning bolt of its lettering, as filled shapes in the color
of the Freelens theme.
