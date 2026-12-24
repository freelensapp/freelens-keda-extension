import { Renderer } from "@freelensapp/extensions";

const {
  Component: { Badge, BadgeBoolean },
} = Renderer;

export interface ExceptionBadgeProps {
  value?: boolean;
  /** The color of True: a class the host styles everywhere, the one `getStatusClass` gives the same state. */
  className: "warning" | "info";
}

/**
 * The status of a condition that is False while all is well, such as Fallback
 * or Paused. `BadgeBoolean` colors False as an error and True as a success,
 * which is the wrong way round for these.
 */
export function ExceptionBadge({ value, className }: ExceptionBadgeProps) {
  if (value === undefined) return <BadgeBoolean />;

  return value ? <Badge label="True" className={className} /> : <Badge label="False" />;
}
