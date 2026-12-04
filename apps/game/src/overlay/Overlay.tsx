/**
 * React overlay root (HUD, dialogue, inventory, journal from WP-04 on).
 * The marker is a developer aid that shows the overlay is mounted; it carries no game text.
 */
export function Overlay() {
  return (
    <div className="overlay-dev-marker" data-testid="overlay-root" aria-hidden="true">
      overlay
    </div>
  );
}
