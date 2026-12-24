/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

// One session with the CRDs of the six kinds of one KEDA release,
// TEST_KEDA_VERSION or the one the types follow, and a test object of each
// kind, without the controller: a view that depends on the status gets one that
// the test writes. The session disconnects the kind cluster, sets up the CRDs,
// connects the cluster again, so that the app reads the CRDs anew, and leaves
// the cluster disconnected; it does not depend on another test file having run.

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  annotateObject,
  appReady,
  clickMenuItem,
  confirmDialog,
  connectApp,
  createScaleTarget,
  customResourcesTree,
  deleteScaleTarget,
  detailsItemValue,
  detailsObjectLink,
  disconnectKindCluster,
  eventingApiVersion,
  expectDetailsApiVersion,
  fillDialogInput,
  installExtension,
  kedaApiVersion,
  kedaVersion,
  menuItemTitles,
  openDetails,
  openKindCluster,
  openListPage,
  openRowMenu,
  patchStatus,
  printerColumns,
  printerColumnValue,
  relatedObjectRow,
  setUpCluster,
  tearDownCluster,
  testNamespace,
  testObjectName,
  triggerFieldValue,
  waitForAnnotation,
  waitForAnnotationsRemoved,
  waitForDetailsItem,
  waitForMenuItem,
  waitForRowBadge,
} from "./extension-helpers";

import type { Frame } from "playwright";

import type { AppSession } from "./extension-helpers";

interface KindView {
  kind: string;
  /** The group and version the details show the test object in. */
  apiVersion: string;
  /** The `id` of the kind's `clusterPages` registration. */
  pageId: string;
  /** An item that the extension's details panel shows for the test object. */
  detailsItem: string;
  /**
   * The printer columns the host shows for the test object: those the extension does not hide. No controller runs, so
   * a condition has no status, and the badge the extension renders for it reads `-`, where the host's own text is empty.
   */
  columns: Record<string, string>;
  /** The extension's items in the row menu of the test object, which is not paused. */
  menuItems: string[];
  /** The kubectl resource of the kind, to read the test object back and to write its status. */
  resource: string;
  namespaced: boolean;
}

const kindViews: KindView[] = [
  {
    kind: "ScaledObject",
    apiVersion: kedaApiVersion,
    pageId: "scaled-objects",
    detailsItem: "Polling Interval",
    columns: { Min: "", Max: "", Ready: "-", Active: "-", Fallback: "-", Paused: "-" },
    menuItems: ["Pause Autoscaling"],
    resource: "scaledobject",
    namespaced: true,
  },
  {
    kind: "ScaledJob",
    apiVersion: kedaApiVersion,
    pageId: "scaled-jobs",
    detailsItem: "Job Containers",
    columns: { Min: "", Max: "", Ready: "-", Active: "-", Paused: "-" },
    menuItems: ["Pause Autoscaling"],
    resource: "scaledjob",
    namespaced: true,
  },
  {
    kind: "TriggerAuthentication",
    apiVersion: kedaApiVersion,
    pageId: "trigger-authentications",
    detailsItem: "Parameters",
    columns: {},
    menuItems: [],
    resource: "triggerauthentication",
    namespaced: true,
  },
  {
    kind: "ClusterTriggerAuthentication",
    apiVersion: kedaApiVersion,
    pageId: "cluster-trigger-authentications",
    detailsItem: "Parameters",
    columns: {},
    menuItems: [],
    resource: "clustertriggerauthentication",
    namespaced: false,
  },
  {
    kind: "CloudEventSource",
    apiVersion: eventingApiVersion,
    pageId: "cloud-event-sources",
    detailsItem: "Destination",
    columns: { Active: "-" },
    menuItems: [],
    resource: "cloudeventsource",
    namespaced: true,
  },
  {
    kind: "ClusterCloudEventSource",
    apiVersion: eventingApiVersion,
    pageId: "cluster-cloud-event-sources",
    detailsItem: "Destination",
    columns: { Active: "-" },
    menuItems: [],
    resource: "clustercloudeventsource",
    namespaced: false,
  },
];

// The titles of every menu item of the extension, to tell them from the host's.
const extensionMenuItems = ["Pause Autoscaling", "Resume Autoscaling"];

const pausedAnnotation = "autoscaling.keda.sh/paused";
const pausedReplicasAnnotation = "autoscaling.keda.sh/paused-replicas";

// A view that follows a change in place shows it once the watch of the host has delivered it.
const follow = { timeout: 60_000, interval: 500 };

/** Conditions as the controller writes them; the reason is what the Status column shows for an error. */
const conditions = (statuses: Record<string, "True" | "False">, reason = "Test") =>
  Object.entries(statuses).map(([type, status]) => ({ type, status, reason, message: "Set by the integration test" }));

// What the Status column sums the conditions up as, with the class that colors its badge. The reasons of the errors
// are those of the controller. A ScaledJob has no Fallback condition.
const statusViews = [
  {
    kind: "ScaledObject",
    pageId: "scaled-objects",
    resource: "scaledobject",
    states: [
      { conditions: conditions({ Ready: "True", Active: "True" }), text: "Active", className: "success" },
      { conditions: conditions({ Ready: "True", Fallback: "True" }), text: "Fallback", className: "warning" },
      {
        conditions: conditions({ Ready: "False" }, "ScaledObjectCheckFailed"),
        text: "ScaledObjectCheckFailed",
        className: "error",
      },
    ],
  },
  {
    kind: "ScaledJob",
    pageId: "scaled-jobs",
    resource: "scaledjob",
    states: [
      { conditions: conditions({ Ready: "True", Active: "False" }), text: "Ready", className: "success" },
      { conditions: conditions({ Ready: "True", Paused: "True" }), text: "Paused", className: "info" },
      {
        conditions: conditions({ Ready: "False" }, "ScaledJobCheckFailed"),
        text: "ScaledJobCheckFailed",
        className: "error",
      },
    ],
  },
];

const kindViewsOf = (...kinds: string[]) => kindViews.filter(({ kind }) => kinds.includes(kind));

describe.skipIf(!(await appReady({ cluster: true })))(`KEDA views with KEDA ${kedaVersion}`, () => {
  let session: AppSession | undefined;
  let frame: Frame;

  beforeAll(
    async () => {
      session = await connectApp();
      await disconnectKindCluster(session);
      setUpCluster();
      await installExtension(session);
      frame = await openKindCluster(session);
    },
    10 * 60 * 1000,
  );

  afterAll(
    async () => {
      let errors: string[] = [];

      try {
        // The errors first: the app refreshes the cluster while it disconnects,
        // and logs errors of its own when the refresh loses the race.
        errors = (await session?.stopCollecting()) ?? [];

        // The cluster then: the app watches the CRDs, and would log errors for
        // CRDs deleted under it.
        if (session) {
          await disconnectKindCluster(session);
        }

        await session?.close();
      } finally {
        tearDownCluster();
      }

      expect(errors).toEqual([]);
    },
    10 * 60 * 1000,
  );

  /** Resumes the test object of the page, whose menu offers that in place of pausing, and offers to pause it again. */
  async function resumeAutoscaling(pageId: string) {
    const row = await openListPage(frame, pageId);
    const menu = await openRowMenu(frame, row);

    await waitForMenuItem(menu, "Resume Autoscaling");
    expect(await menuItemTitles(menu)).not.toContain("Pause Autoscaling");
    await clickMenuItem(frame, menu, "Resume Autoscaling");
    await menu.waitFor({ state: "hidden" });

    await waitForMenuItem(await openRowMenu(frame, row), "Pause Autoscaling");
  }

  it.each(kindViews)("lists the $kind test object", async ({ pageId }) => {
    await openListPage(frame, pageId);
  });

  it.each(kindViews)(
    "shows the details of the $kind test object",
    async ({ apiVersion, pageId, detailsItem, columns }) => {
      const row = await openListPage(frame, pageId);

      await openDetails(frame, row, detailsItem);
      await expectDetailsApiVersion(frame, apiVersion);
      // A name that the CRD does not have hides nothing, and the host does not say so.
      expect(await printerColumns(frame)).toEqual(columns);
    },
  );

  it.each(kindViews)("shows the extension's menu items for the $kind test object", async ({ pageId, menuItems }) => {
    const row = await openListPage(frame, pageId);
    const menu = await openRowMenu(frame, row);

    for (const title of menuItems) {
      await waitForMenuItem(menu, title);
    }

    const titles = await menuItemTitles(menu);

    expect(titles.filter((title) => extensionMenuItems.includes(title))).toEqual(menuItems);
  });

  it("pauses the ScaledObject test object at the replicas typed in the dialog, after asking", async () => {
    const row = await openListPage(frame, "scaled-objects");
    const menu = await openRowMenu(frame, row);

    await clickMenuItem(frame, menu, "Pause Autoscaling");
    await fillDialogInput(frame, "0");
    await confirmDialog(frame, "Pause");

    expect(await waitForAnnotation("scaledobject", true, pausedReplicasAnnotation)).toBe("0");
  });

  it("resumes the ScaledObject test object, by removing both annotations", async () => {
    // Paused by the test before, with the number of replicas; the user added the other annotation.
    annotateObject("scaledobject", true, pausedAnnotation, "true");
    await resumeAutoscaling("scaled-objects");

    await waitForAnnotationsRemoved("scaledobject", true, [pausedAnnotation, pausedReplicasAnnotation]);
  });

  it("pauses the autoscaling of the ScaledJob test object, after asking", async () => {
    const row = await openListPage(frame, "scaled-jobs");
    const menu = await openRowMenu(frame, row);

    await clickMenuItem(frame, menu, "Pause Autoscaling");
    await confirmDialog(frame, "Pause");

    expect(await waitForAnnotation("scaledjob", true, pausedAnnotation)).toBe("true");
  });

  it("resumes the autoscaling of the ScaledJob test object, by removing the annotation", async () => {
    await resumeAutoscaling("scaled-jobs");

    await waitForAnnotationsRemoved("scaledjob", true, [pausedAnnotation]);
  });

  it("shows the fields of the trigger of the ScaledObject in a table", async () => {
    const row = await openListPage(frame, "scaled-objects");

    await openDetails(frame, row, "Trigger Details");

    expect(await triggerFieldValue(frame, "threshold").textContent()).toBe("10");
    expect(await triggerFieldValue(frame, "serverAddress").textContent()).toBe("http://prometheus.monitoring:9090");
  });

  it("links the trigger of the ScaledObject to its TriggerAuthentication", async () => {
    const row = await openListPage(frame, "scaled-objects");

    await openDetails(frame, row, "Trigger Details");
    await triggerFieldValue(frame, "Authentication").locator("a").click();
    await waitForDetailsItem(frame, "Parameters");

    expect(await detailsObjectLink(frame)).toBe(
      `/apis/${kedaApiVersion}/namespaces/${testNamespace}/triggerauthentications/${testObjectName}`,
    );
  });

  it("shows what the ScaledObject ties together, with a mark on the Deployment that does not exist", async () => {
    const row = await openListPage(frame, "scaled-objects");

    await openDetails(frame, row, "Trigger Details");

    const target = relatedObjectRow(frame, "Scale Target").locator("td");

    expect(await target.first().textContent()).toBe(`Deployment/${testObjectName}`);
    expect(await target.last().textContent()).toContain("Not found");
    // A link: the Secret of the TriggerAuthentication exists, and has the key.
    expect(await relatedObjectRow(frame, "connection").locator("a").textContent()).toBe(
      `Secret/${testObjectName}, key connection`,
    );
  });

  it("follows the scale target of the ScaledObject in the open details, as it is created and deleted", async () => {
    const row = await openListPage(frame, "scaled-objects");

    await openDetails(frame, row, "Trigger Details");

    const target = relatedObjectRow(frame, "Scale Target").locator("td");
    const state = () => target.last().textContent();

    await expect.poll(state, follow).toContain("Not found");

    // The panel reads the objects again when the ScaledObject changes, which the controller does with its status.
    createScaleTarget();
    patchStatus("scaledobject", true, {
      scaleTargetKind: "apps/v1.Deployment",
      scaleTargetGVKR: { group: "apps", version: "v1", kind: "Deployment", resource: "deployments" },
      conditions: conditions({ Ready: "True" }),
    });
    await expect.poll(state, follow).toBe("0 replicas");
    expect(await target.first().locator("a").textContent()).toBe(`Deployment/${testObjectName}`);

    deleteScaleTarget();
    patchStatus("scaledobject", true, { conditions: conditions({ Ready: "False" }, "ScaledObjectCheckFailed") });
    await expect.poll(state, follow).toContain("Not found");
  });

  it.each(statusViews)("follows the status of the $kind in the open list", async ({ pageId, resource, states }) => {
    const row = await openListPage(frame, pageId);

    for (const { conditions, text, className } of states) {
      patchStatus(resource, true, { conditions });
      await waitForRowBadge(row, text, className);
    }
  });

  it("follows the conditions of the ScaledObject in the open details", async () => {
    const row = await openListPage(frame, "scaled-objects");
    const columns = () => printerColumns(frame);

    patchStatus("scaledobject", true, {
      conditions: conditions({ Ready: "True", Active: "True", Fallback: "False", Paused: "False" }),
    });
    await openDetails(frame, row, "Trigger Details");
    await expect
      .poll(columns, follow)
      .toEqual({ Min: "", Max: "", Ready: "True", Active: "True", Fallback: "False", Paused: "False" });
    // Neither is a problem while it is False.
    expect(await printerColumnValue(frame, "Fallback").locator(".warning").count()).toBe(0);
    expect(await printerColumnValue(frame, "Paused").locator(".info").count()).toBe(0);

    patchStatus("scaledobject", true, {
      conditions: conditions({ Ready: "True", Active: "False", Fallback: "True", Paused: "True" }),
    });
    await expect
      .poll(columns, follow)
      .toEqual({ Min: "", Max: "", Ready: "True", Active: "False", Fallback: "True", Paused: "True" });
    expect(await printerColumnValue(frame, "Fallback").locator(".warning").count()).toBe(1);
    expect(await printerColumnValue(frame, "Paused").locator(".info").count()).toBe(1);
  });

  it.each(kindViewsOf("CloudEventSource", "ClusterCloudEventSource"))(
    "follows the Active condition of the $kind in the open list and details",
    async ({ pageId, resource, namespaced, detailsItem }) => {
      const row = await openListPage(frame, pageId);

      patchStatus(resource, namespaced, { conditions: conditions({ Active: "True" }) });
      await waitForRowBadge(row, "True");

      await openDetails(frame, row, detailsItem);
      await expect.poll(() => printerColumns(frame), follow).toEqual({ Active: "True" });

      patchStatus(resource, namespaced, { conditions: conditions({ Active: "False" }) });
      await expect.poll(() => printerColumns(frame), follow).toEqual({ Active: "False" });
    },
  );

  it.each(kindViewsOf("TriggerAuthentication", "ClusterTriggerAuthentication"))(
    "shows the objects that use the $kind once its status names them",
    async ({ pageId, resource, namespaced, detailsItem }) => {
      const row = await openListPage(frame, pageId);

      await openDetails(frame, row, detailsItem);
      expect(await detailsItemValue(frame, "Used By").count()).toBe(0);

      patchStatus(resource, namespaced, { scaledobjects: testObjectName, scaledjobs: testObjectName });
      await waitForDetailsItem(frame, "Used By");

      const usedBy = detailsItemValue(frame, "Used By");

      expect(await usedBy.textContent()).toBe(`ScaledObject/${testObjectName}, ScaledJob/${testObjectName}`);
      // The objects that use a cluster-scoped authentication may be in any namespace, so they are not linked.
      expect(await usedBy.locator("a").count()).toBe(namespaced ? 2 : 0);
    },
  );

  it("leaves the kinds of KEDA out of the Custom Resources group of the sidebar", async () => {
    const titles = await customResourcesTree(frame);

    expect(titles).toContain("Definitions");
    expect(titles).not.toContain("keda.sh");
    expect(titles).not.toContain("eventing.keda.sh");
  });
});
