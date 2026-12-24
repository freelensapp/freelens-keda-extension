// @vitest-environment jsdom

import { Renderer } from "@freelensapp/extensions";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { formatQuantity, getTriggerIndex, getTriggerValues } from "./external-metrics";
import { ScaledObject } from "./scaledobject/scaledobject-v1alpha1";

const buildScaledObject = (externalMetricNames?: string[]) =>
  new ScaledObject({
    apiVersion: "keda.sh/v1alpha1",
    kind: "ScaledObject",
    metadata: {
      name: "checkout-api",
      namespace: "storefront",
      selfLink: "/apis/keda.sh/v1alpha1/namespaces/storefront/scaledobjects/checkout-api",
    },
    spec: { scaleTargetRef: { name: "checkout-api" }, triggers: [] },
    status: externalMetricNames && { externalMetricNames },
  });

// The external metrics API, reduced to the value it serves per metric name; a missing name fails, as a 404 does.
const stubMetrics = (values: Record<string, string>) =>
  vi.spyOn(Renderer.K8sApi.KubeJsonApi.prototype, "get").mockImplementation(async (...args: unknown[]) => {
    const name = String(args[0]).split("/").at(-1) ?? "";

    if (!(name in values)) throw new Error("not found");

    return { items: [{ metricName: name, value: values[name] }] };
  });

// A details panel renders in a cluster frame, where the active cluster of the catalog is the cluster of the frame.
const stubActiveCluster = (id?: string) =>
  vi
    .spyOn(Renderer.Catalog, "getActiveCluster")
    .mockReturnValue(id === undefined ? undefined : ({ id } as ReturnType<typeof Renderer.Catalog.getActiveCluster>));

beforeEach(() => {
  stubActiveCluster("cluster-of-the-frame");
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("getTriggerIndex", () => {
  it("is the index the controller puts at the start of the metric name", () => {
    expect(getTriggerIndex("s0-cron-Europe-Rome-08xx1-5-020xx1-5")).toBe(0);
    expect(getTriggerIndex("s2-prometheus")).toBe(2);
    expect(getTriggerIndex("s12-rabbitmq-orders")).toBe(12);
  });

  it("is undefined for a name of another form", () => {
    expect(getTriggerIndex("prometheus")).toBe(undefined);
    expect(getTriggerIndex("sx-prometheus")).toBe(undefined);
  });
});

describe("formatQuantity", () => {
  it("leaves a whole number as it is", () => {
    expect(formatQuantity("0")).toBe("0");
    expect(formatQuantity("42")).toBe("42");
    expect(formatQuantity("1234567890123456789")).toBe("1234567890123456789");
  });

  it("turns thousandths into a decimal number", () => {
    expect(formatQuantity("1500m")).toBe("1.5");
    expect(formatQuantity("250m")).toBe("0.25");
    expect(formatQuantity("-500m")).toBe("-0.5");
  });

  it("shows no rounding error of a float", () => {
    for (let milli = 1; milli <= 10_000; milli++) {
      expect(formatQuantity(`${milli}m`)).toBe(String(milli / 1000));
    }
  });

  it("turns thousands and more, which the API writes with a suffix, into a plain number", () => {
    expect(formatQuantity("5k")).toBe("5000");
    expect(formatQuantity("-2M")).toBe("-2000000");
    expect(formatQuantity("3G")).toBe("3000000000");
    expect(formatQuantity("1T")).toBe("1000000000000");
    expect(formatQuantity("1P")).toBe("1000000000000000");
    expect(formatQuantity("12e3")).toBe("12000");
  });

  it("leaves what is not a quantity with a decimal suffix as it is written", () => {
    expect(formatQuantity("2Ki")).toBe("2Ki");
    expect(formatQuantity("")).toBe("");
    expect(formatQuantity("n/a")).toBe("n/a");
  });
});

describe("getTriggerValues", () => {
  it("reads each external metric of the object, in its namespace and by its name", async () => {
    const get = stubMetrics({ "s2-prometheus": "1500m", "s3-cron-Europe-Rome-08xx1-5-020xx1-5": "1" });
    const object = buildScaledObject(["s2-prometheus", "s3-cron-Europe-Rome-08xx1-5-020xx1-5"]);

    expect(await getTriggerValues(object)).toEqual(
      new Map([
        [2, "1.5"],
        [3, "1"],
      ]),
    );
    expect(get).toHaveBeenCalledWith("/apis/external.metrics.k8s.io/v1beta1/namespaces/storefront/s2-prometheus", {
      query: { labelSelector: "scaledobject.keda.sh/name=checkout-api" },
    });
  });

  it("asks the host's client of the cluster of the frame", async () => {
    const forCluster = vi.spyOn(Renderer.K8sApi.KubeJsonApi, "forCluster");

    stubMetrics({ "s0-prometheus": "3" });

    expect(await getTriggerValues(buildScaledObject(["s0-prometheus"]))).toEqual(new Map([[0, "3"]]));
    expect(forCluster).toHaveBeenCalledWith("cluster-of-the-frame");
  });

  it("makes no request where no cluster is active, as outside a cluster frame", async () => {
    const forCluster = vi.spyOn(Renderer.K8sApi.KubeJsonApi, "forCluster");
    const get = stubMetrics({ "s0-prometheus": "3" });

    stubActiveCluster(undefined);

    expect(await getTriggerValues(buildScaledObject(["s0-prometheus"]))).toEqual(new Map());
    expect(forCluster).not.toHaveBeenCalled();
    expect(get).not.toHaveBeenCalled();
  });

  it("leaves out a metric that cannot be read, and keeps the others", async () => {
    stubMetrics({ "s1-prometheus": "7" });

    expect(await getTriggerValues(buildScaledObject(["s0-kafka-orders", "s1-prometheus"]))).toEqual(
      new Map([[1, "7"]]),
    );
  });

  it("makes no request for an object with no external metric", async () => {
    const get = stubMetrics({});

    expect(await getTriggerValues(buildScaledObject())).toEqual(new Map());
    expect(await getTriggerValues(buildScaledObject([]))).toEqual(new Map());
    expect(get).not.toHaveBeenCalled();
  });
});
