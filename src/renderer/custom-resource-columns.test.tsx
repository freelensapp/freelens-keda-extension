// @vitest-environment jsdom

import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { customResourceColumns } from "./custom-resource-columns";

afterEach(cleanup);

// The printer columns of the CRDs of KEDA v2.21.2, `config/crd/bases/` of kedacore/keda, but `Age`, which the host
// leaves out of the details itself. The integration tests check the names against the CRDs they apply.
const authentication = ["PodIdentity", "Secret", "Env", "VaultAddress", "ScaledObjects", "ScaledJobs"];
const conditions = ["Ready", "Active", "Fallback", "Paused"];
const crdColumns: Record<string, string[]> = {
  ScaledObject: ["ScaleTargetKind", "ScaleTargetName", "Min", "Max", ...conditions, "Triggers", "Authentications"],
  ScaledJob: ["Min", "Max", "Ready", "Active", "Paused", "Triggers", "Authentications"],
  TriggerAuthentication: authentication,
  ClusterTriggerAuthentication: [...authentication, "FilePath"],
  CloudEventSource: ["Active"],
  ClusterCloudEventSource: ["Active"],
};

describe("customResourceColumns", () => {
  it("has one registration for each kind", () => {
    expect(customResourceColumns.map(({ kind }) => kind).toSorted()).toEqual(Object.keys(crdColumns).toSorted());
  });

  it.each(customResourceColumns)("names every column of the CRD of $kind but Min and Max", ({ kind, columns }) => {
    expect(Object.keys(columns).toSorted()).toEqual(
      crdColumns[kind].filter((name) => name !== "Min" && name !== "Max").toSorted(),
    );
  });

  it.each(customResourceColumns)("renders the conditions of $kind and hides the rest", ({ columns }) => {
    for (const [name, column] of Object.entries(columns)) {
      expect(column.hidden ?? false, name).toBe(!conditions.includes(name));
    }
  });

  it.each([
    ["True", "True"],
    ["False", "False"],
    ["Unknown", "-"],
    [undefined, "-"],
  ])("renders the condition %s as %s", (value, text) => {
    const Render = customResourceColumns[0].columns.Ready.Render!;
    const { container } = render(
      <Render object={{}} value={value} column={{ name: "Ready", type: "string", jsonPath: "" }} />,
    );

    expect(container.textContent).toBe(text);
  });

  it.each([
    ["Fallback", "True", "warning"],
    ["Fallback", "False", null],
    ["Paused", "True", "info"],
    ["Paused", "False", null],
  ] as const)("renders %s %s with the class %s", (name, value, className) => {
    const Render = customResourceColumns[0].columns[name].Render!;
    const { container } = render(<Render object={{}} value={value} column={{ name, type: "string", jsonPath: "" }} />);

    expect(container.textContent).toBe(value);
    expect(container.firstElementChild?.getAttribute("class")).toBe(className);
  });
});
