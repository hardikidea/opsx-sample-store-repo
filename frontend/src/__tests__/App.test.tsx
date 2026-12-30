import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { App } from "../App";

describe("App", () => {
  it("renders the page title", () => {
    render(<App title="Store Frontend" />);
    expect(screen.getByTestId("title").textContent).toBe("Store Frontend");
  });

  it("renders the default subtitle", () => {
    render(<App />);
    expect(screen.getByTestId("subtitle").textContent).toBe(
      "React + TypeScript + Vite"
    );
  });

  it("renders the default title when none provided", () => {
    render(<App />);
    expect(screen.getByTestId("title")).toHaveTextContent(
      "opsx-sample-store-repo"
    );
  });
});
