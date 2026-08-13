import { Component, type ReactNode } from "react";
import { useGame } from "./store";

type Props = { children: ReactNode };
type State = { error: Error | null };

/**
 * Local error boundary for the Inventory UI. If anything throws inside the
 * inventory render, we close it cleanly instead of letting the error bubble
 * to the route's errorComponent (which would otherwise remount the whole
 * Game and respawn the player).
 */
export class InventoryBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error("[InventoryBoundary] caught render error:", error);
    // Reset the boundary shortly so the UI can try to render again on next state change.
    setTimeout(() => this.setState({ error: null }), 50);
  }

  render() {
    if (this.state.error) return null;
    return this.props.children;
  }
}
