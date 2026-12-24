import { type Common, Renderer } from "@freelensapp/extensions";
import { CloudEventSource } from "./api/cloudeventsource/cloudeventsource-v1alpha1";
import { ClusterCloudEventSource } from "./api/clustercloudeventsource/clustercloudeventsource-v1alpha1";
import { ClusterTriggerAuthentication } from "./api/clustertriggerauthentication/clustertriggerauthentication-v1alpha1";
import { ScaledJob } from "./api/scaledjob/scaledjob-v1alpha1";
import { ScaledObject } from "./api/scaledobject/scaledobject-v1alpha1";
import { parseConditionStatus } from "./api/status-helpers";
import { TriggerAuthentication } from "./api/triggerauthentication/triggerauthentication-v1alpha1";
import { ExceptionBadge } from "./components/exception-badge";

const {
  Component: { BadgeBoolean },
} = Renderer;

/** The status of a condition, as the list pages show it: a badge, and `-` for Unknown or no condition. */
function ConditionColumn({ value }: Common.Types.CustomResourceColumnProps) {
  return <BadgeBoolean value={parseConditionStatus(value)} />;
}

function FallbackColumn({ value }: Common.Types.CustomResourceColumnProps) {
  return <ExceptionBadge value={parseConditionStatus(value)} className="warning" />;
}

function PausedColumn({ value }: Common.Types.CustomResourceColumnProps) {
  return <ExceptionBadge value={parseConditionStatus(value)} className="info" />;
}

const condition = { Render: ConditionColumn };
const fallback = { Render: FallbackColumn };
const paused = { Render: PausedColumn };
const hidden = { hidden: true } as const;

const authenticationColumns = {
  PodIdentity: hidden,
  Secret: hidden,
  Env: hidden,
  VaultAddress: hidden,
  ScaledObjects: hidden,
  ScaledJobs: hidden,
};

/**
 * How the host shows the printer columns of the CRDs in the details, and in
 * its own list of a kind: a column whose value the panel of the extension shows
 * is hidden, and a condition is a badge. The host ignores a name the CRD does not
 * have, without a log, so the tests compare the names with the CRDs.
 */
export const customResourceColumns = [
  Renderer.K8sApi.columnsFor(ScaledObject, {
    columns: {
      // The Scale Target of `RelatedObjects`.
      ScaleTargetKind: hidden,
      ScaleTargetName: hidden,
      Ready: condition,
      Active: condition,
      Fallback: fallback,
      Paused: paused,
      // The badges and the Authentication of `Triggers`.
      Triggers: hidden,
      Authentications: hidden,
    },
  }),
  Renderer.K8sApi.columnsFor(ScaledJob, {
    columns: {
      Ready: condition,
      Active: condition,
      Paused: paused,
      Triggers: hidden,
      Authentications: hidden,
    },
  }),
  Renderer.K8sApi.columnsFor(TriggerAuthentication, { columns: authenticationColumns }),
  Renderer.K8sApi.columnsFor(ClusterTriggerAuthentication, {
    columns: { ...authenticationColumns, FilePath: hidden },
  }),
  Renderer.K8sApi.columnsFor(CloudEventSource, { columns: { Active: condition } }),
  Renderer.K8sApi.columnsFor(ClusterCloudEventSource, { columns: { Active: condition } }),
];
