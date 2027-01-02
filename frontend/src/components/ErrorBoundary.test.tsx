import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { type ReactNode } from "react";
import { ErrorBoundary } from "./ErrorBoundary";

function Boom(): never {
  throw new Error("render boom");
}

function NoOp(): ReactNode {
  return <div data-testid="children">children</div>;
}

describe("ErrorBoundary", () => {
  let onReload: () => void;

  beforeEach(() => {
    onReload = vi.fn() as unknown as () => void;
  });

  it("renders children when no error occurs", () => {
    render(
      <ErrorBoundary onReload={onReload}>
        <NoOp />
      </ErrorBoundary>
    );
    expect(screen.getByTestId("children")).toBeInTheDocument();
    expect(screen.queryByText(/something went wrong/i)).not.toBeInTheDocument();
  });

  it("catches a render error and shows a reload fallback", async () => {
    render(
      <ErrorBoundary onReload={onReload}>
        <Boom />
      </ErrorBoundary>
    );
    expect(screen.getByText(/something went wrong/i)).toBeInTheDocument();
    expect(screen.queryByTestId("children")).not.toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByText(/reload/i));
    });
    expect(onReload).toHaveBeenCalled();
    // A persistently-throwing child returns to the fallback after reload.
    expect(screen.getByText(/something went wrong/i)).toBeInTheDocument();
  });

  it("records the error message in the fallback", () => {
    render(
      <ErrorBoundary onReload={onReload}>
        <Boom />
      </ErrorBoundary>
    );
    expect(screen.getByText(/render boom/i)).toBeInTheDocument();
  });
});
