// Minimal stub of `@freelensapp/extensions` for unit tests.
//
// The published package is a shim that reads `Common`, `Main` and `Renderer`
// off `globalThis.FreelensExtensionApi`, which the Freelens host sets before it
// loads an extension. A Vitest process has no host, so importing the real
// package throws. `vitest.config.ts` aliases the import to this file instead.
// The package ships no mocks of its own to use in its place.
//
// Only the surface the tests exercise is stubbed here, and only at runtime: the
// tests are type-checked against the real declaration of the package. Extend it
// as your tests need more of the host API.
import React from "react";
import { vi } from "vitest";

class LensExtensionKubeObject {
  apiVersion?: string;
  kind?: string;
  metadata?: { name?: string; namespace?: string; uid?: string; creationTimestamp?: string };
  spec?: unknown;
  status?: unknown;

  constructor(data: Record<string, unknown> = {}) {
    Object.assign(this, data);
  }

  // As the host's, the uid.
  getId() {
    return this.metadata?.uid ?? "";
  }

  // As the host's, from the metadata.
  getName() {
    return this.metadata?.name ?? "";
  }

  // An empty namespace is undefined, as the host's.
  getNs() {
    return this.metadata?.namespace || undefined;
  }

  // The host returns the store it registered for one of the class's
  // `crd.apiVersions`, and throws when there is none. Without a host there is
  // never one; a test that needs a store spies on `getStore` of its class.
  static getStore(): never {
    throw new Error(`Store for ${this.name} is not registered. Extension won't work correctly.`);
  }
}

// Host components, reduced to what the tests render.
function Badge({
  label,
  className,
  children,
  tooltip,
}: {
  label?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
  tooltip?: React.ReactNode;
}) {
  return React.createElement("span", { className, title: tooltip }, label, children);
}

// The texts of the host's.
function BadgeBoolean({ value }: { value?: boolean }) {
  return React.createElement("span", null, value === undefined ? "-" : value ? "True" : "False");
}

function Icon({ material, title, interactive }: { material?: string; title?: string; interactive?: boolean }) {
  return React.createElement("span", { title, "data-interactive": interactive }, material ?? "");
}

function MenuItem({ children, onClick }: { children?: React.ReactNode; onClick?: (event: unknown) => void }) {
  return React.createElement("div", { onClick }, children);
}

function DrawerItem({
  name,
  hidden,
  children,
}: {
  name?: React.ReactNode;
  hidden?: boolean;
  children?: React.ReactNode;
}) {
  return hidden ? null : React.createElement("div", null, React.createElement("span", null, name), children);
}

function LinkToObject({ content }: { content?: React.ReactNode }) {
  return React.createElement("a", null, content);
}

function DrawerTitle({ children }: { children?: React.ReactNode }) {
  return React.createElement("h3", null, children);
}

// Only the `open` static the menu items call; tests spy on it and run the
// `ok` callback they are given.
const ConfirmDialog = {
  open: vi.fn(),
};

// The host's Input, reduced to an input that reports its value as the host's does, before the event.
function Input({
  onChange,
  ...props
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange"> & {
  onChange?: (value: string, event: React.ChangeEvent<HTMLInputElement>) => void;
}) {
  return React.createElement("input", { ...props, onChange: (event) => onChange?.(event.target.value, event) });
}

export const Renderer = {
  // No cluster is active, as in the root frame; a test of a cluster frame spies on `getActiveCluster`.
  Catalog: { getActiveCluster: (): unknown => undefined },
  Component: {
    Badge,
    BadgeBoolean,
    ConfirmDialog,
    DrawerItem,
    DrawerTitle,
    Icon,
    Input,
    LinkToObject,
    MenuItem,
  },
  K8sApi: {
    LensExtensionKubeObject,
    // As the host's, for a model class: the kind and the versions come from it.
    columnsFor: (
      { kind, crd }: { kind: string; crd: { apiVersions: string[] } },
      { columns }: { columns: Record<string, unknown> },
    ) => ({ kind, apiVersions: crd.apiVersions, columns }),
    KubeApi: class KubeApi {},
    KubeObjectStore: class KubeObjectStore {},
    // Serves nothing; a test that needs a response spies on `get` of the prototype. `forCluster` gives the same
    // client for any cluster.
    KubeJsonApi: class KubeJsonApi {
      static forCluster() {
        return new KubeJsonApi();
      }

      async get(): Promise<unknown> {
        return {};
      }
    },
    // Finds no HPA; a test that needs one spies on `get`.
    hpaApi: { get: async (): Promise<unknown> => null },
    // Knows no kind; a test that needs objects spies on `getApiByKind`.
    apiManager: { getApiByKind: (): unknown => undefined },
  },
};

export const Common = {
  logger: {
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
};
