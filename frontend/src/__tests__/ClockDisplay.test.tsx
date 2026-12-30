import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ClockDisplay } from "../components/ClockDisplay";
import { Clock } from "../infrastructure/clock";

describe("ClockDisplay", () => {
  it("renders deterministic time from a Nullable clock", () => {
    const clock = Clock.createNull("2024-06-15T12:30:00Z");

    render(<ClockDisplay clock={clock} />);

    expect(screen.getByTestId("time").textContent).toBe(
      "2024-06-15T12:30:00.000Z"
    );
  });

  it("renders real time from the production clock", () => {
    const clock = Clock.create();

    render(<ClockDisplay clock={clock} />);

    const timeText = screen.getByTestId("time").textContent;
    expect(timeText).toMatch(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}.\d{3}Z/);
  });
});
