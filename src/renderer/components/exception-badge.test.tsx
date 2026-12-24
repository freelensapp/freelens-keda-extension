// @vitest-environment jsdom

import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ExceptionBadge } from "./exception-badge";

afterEach(cleanup);

describe("ExceptionBadge", () => {
  it.each([
    [true, "True", "warning"],
    [false, "False", null],
    [undefined, "-", null],
  ])("renders %s as %s with the class %s", (value, text, className) => {
    const { container } = render(<ExceptionBadge value={value} className="warning" />);

    expect(container.textContent).toBe(text);
    expect(container.firstElementChild?.getAttribute("class")).toBe(className);
  });
});
