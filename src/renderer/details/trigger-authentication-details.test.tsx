// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ClusterTriggerAuthentication } from "../api/clustertriggerauthentication/clustertriggerauthentication-v1alpha1";
import { TriggerAuthentication } from "../api/triggerauthentication/triggerauthentication-v1alpha1";
import { TriggerAuthenticationDetails } from "./trigger-authentication-details";

import type { TriggerAuthenticationSpec, TriggerAuthenticationStatus } from "../api/types";

afterEach(cleanup);

const namespaced = (spec: TriggerAuthenticationSpec, status?: TriggerAuthenticationStatus) =>
  new TriggerAuthentication({
    apiVersion: "keda.sh/v1alpha1",
    kind: "TriggerAuthentication",
    metadata: {
      name: "example-auth",
      namespace: "default",
      selfLink: "/apis/keda.sh/v1alpha1/namespaces/default/triggerauthentications/example-auth",
    },
    spec,
    status,
  });

const cluster = (spec: TriggerAuthenticationSpec, status?: TriggerAuthenticationStatus) =>
  new ClusterTriggerAuthentication({
    apiVersion: "keda.sh/v1alpha1",
    kind: "ClusterTriggerAuthentication",
    metadata: {
      name: "example-auth",
      selfLink: "/apis/keda.sh/v1alpha1/clustertriggerauthentications/example-auth",
    },
    spec,
    status,
  });

const item = (name: string) => screen.getByText(name).parentElement?.textContent;

// `customResourceColumns` hides the printer columns of both CRDs, so the panel has the value of each of them.
describe("TriggerAuthenticationDetails", () => {
  it("shows a pod identity that is its provider alone", () => {
    render(<TriggerAuthenticationDetails object={cluster({ podIdentity: { provider: "azure-workload" } })} />);

    expect(item("Pod Identity")).toBe("Pod Identityazure-workload");
  });

  it("shows the settings of a pod identity next to its provider", () => {
    render(
      <TriggerAuthenticationDetails
        object={cluster({ podIdentity: { provider: "aws", roleArn: "arn:aws:iam::1:role/keda" } })}
      />,
    );

    expect(item("Pod Identity")).toBe("Pod Identityaws (role ARN: arn:aws:iam::1:role/keda)");
  });

  it("shows the file path of a ClusterTriggerAuthentication", () => {
    render(<TriggerAuthenticationDetails object={cluster({ filePath: "/mnt/creds" })} />);

    expect(item("File Path")).toBe("File Path/mnt/creds");
  });

  it("shows the names of the Secrets and the variables, and the address of the Vault", () => {
    const { container } = render(
      <TriggerAuthenticationDetails
        object={cluster({
          secretTargetRef: [{ parameter: "password", name: "db-secret", key: "password" }],
          env: [{ parameter: "host", name: "DB_HOST" }],
          hashiCorpVault: { address: "https://vault:8200", authentication: "token", secrets: [] },
        })}
      />,
    );

    expect([...container.querySelectorAll("td:nth-child(3)")].map((cell) => cell.textContent)).toEqual([
      "db-secret",
      "DB_HOST",
    ]);
    expect(item("HashiCorp Vault")).toBe("HashiCorp Vaulthttps://vault:8200 (authentication: token)");
  });

  it("names the objects that use a ClusterTriggerAuthentication, whose namespace is not known, without a link", () => {
    const { container } = render(
      <TriggerAuthenticationDetails object={cluster({}, { scaledobjects: "orders", scaledjobs: "report" })} />,
    );

    expect(item("Used By")).toBe("Used ByScaledObject/orders, ScaledJob/report");
    expect(container.querySelectorAll("a")).toHaveLength(0);
  });

  it("links the ScaledObjects and ScaledJobs that use a TriggerAuthentication in one item", () => {
    const { container } = render(
      <TriggerAuthenticationDetails
        object={namespaced({}, { scaledobjects: "orders,payments", scaledjobs: "report" })}
      />,
    );

    expect(screen.getByText("Used By").parentElement?.textContent).toBe(
      "Used ByScaledObject/orders, ScaledObject/payments, ScaledJob/report",
    );
    // The stub of LinkToObject renders an anchor without href, which has no link role.
    expect(container.querySelectorAll("a")).toHaveLength(3);
  });
});
