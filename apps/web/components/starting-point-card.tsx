import { startingPointFor } from "@/lib/starting-points";

export function StartingPointCard({
  point,
}: {
  point: NonNullable<ReturnType<typeof startingPointFor>>;
}) {
  return (
    <aside className="starting-point" aria-label="Reviewed starting point">
      <div>
        <span className="starting-point-kicker">A place to start</span>
        <strong>{point.name}</strong>
        <p>{point.setup}</p>
      </div>
      <a href={point.url} target="_blank" rel="noopener noreferrer">
        {point.label}
        <span>Opens in a new tab</span>
      </a>
    </aside>
  );
}
