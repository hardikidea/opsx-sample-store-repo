import { Clock } from "../infrastructure/clock";

type Props = {
  clock: Clock;
};

export function ClockDisplay({ clock }: Props) {
  return (
    <div data-testid="clock-display">
      <span data-testid="time">{clock.now()}</span>
    </div>
  );
}

export default ClockDisplay;
