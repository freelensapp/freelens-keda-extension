import { Common, Renderer } from "@freelensapp/extensions";
import { ScaledObject } from "./scaledobject/scaledobject-v1alpha1";

// The current value of the triggers of a ScaledObject, from the external
// metrics API, `external.metrics.k8s.io`, which the metrics server of KEDA
// serves in every installation and the HPA reads. A ScaledJob has no HPA, and
// its triggers are not served there.

/** `ExternalMetricValueList` of `external.metrics.k8s.io/v1beta1`, reduced to what is read. */
interface ExternalMetricValueList {
  items?: { metricName?: string; value?: string }[];
}

/**
 * The index, in `spec.triggers`, of the trigger an external metric belongs to:
 * the controller names the metric `s<index>-<scaler>-...`. The cpu and memory
 * triggers are resource metrics of the HPA and have no external metric, so the
 * indexes of the names can skip.
 */
export function getTriggerIndex(metricName: string): number | undefined {
  const index = /^s(\d+)-/.exec(metricName)?.[1];

  return index === undefined ? undefined : Number(index);
}

/**
 * A quantity of the API as a plain number, to compare with the target in the
 * metadata of the trigger: the API writes 1.5 as `1500m` and 5000 as `5k`. A
 * text that is not a quantity with a decimal suffix is shown as it is written.
 */
export function formatQuantity(quantity: string): string {
  // Already plain, and exact: a number below would round one of more than 15 digits.
  if (/^-?\d+$/.test(quantity)) return quantity;

  const value = Common.Util.cpuUnitsToNumber(quantity);

  // The host multiplies floats, which makes 0.013000000000000001 of `13m`: 15 digits are the ones a number keeps.
  return value === undefined || Number.isNaN(value) ? quantity : String(Number(value.toPrecision(15)));
}

/**
 * The current value of each trigger of the object that has an external metric,
 * by the index of the trigger. A trigger whose metric cannot be read is left
 * out: the API is not served, or the user may not read it. Each request makes
 * the metrics server of KEDA ask the scaler, as a poll of the controller does.
 * Outside a cluster frame there is no cluster to ask, and no value.
 */
export async function getTriggerValues(object: ScaledObject): Promise<Map<number, string>> {
  const values = new Map<number, string>();
  const names = ScaledObject.getExternalMetricNames(object);

  if (names.length === 0) return values;

  // The host's client for a cluster, which knows how its proxy addresses one. A panel renders in a cluster frame,
  // where the active cluster of the catalog is the cluster of the frame. Asked for here, when a panel reads, never
  // when the module loads.
  const clusterId = Renderer.Catalog.getActiveCluster()?.id;

  if (!clusterId) return values;

  const api = Renderer.K8sApi.KubeJsonApi.forCluster(clusterId);
  const path = `/apis/external.metrics.k8s.io/v1beta1/namespaces/${object.getNs()}`;
  const query = { labelSelector: `scaledobject.keda.sh/name=${object.getName()}` };

  await Promise.all(
    names.map(async (name) => {
      const index = getTriggerIndex(name);

      if (index === undefined) return;

      try {
        const list = await api.get<ExternalMetricValueList>(`${path}/${name}`, { query });
        const value = list.items?.[0]?.value;

        if (value !== undefined) values.set(index, formatQuantity(value));
      } catch {
        // Left out, as documented above.
      }
    }),
  );

  return values;
}
