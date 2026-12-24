import { Component, type ErrorInfo, type ReactNode } from "react";

interface OrbitErrorBoundaryProps {
  mode: "overlay" | "settings";
  onRecover?: () => void;
  children: ReactNode;
}

interface OrbitErrorBoundaryState {
  hasError: boolean;
}

export function getErrorBoundaryCopy(mode: "overlay" | "settings", isEnglish: boolean) {
  if (mode === "overlay") {
    return {
      title: isEnglish ? "Saturnus Actio paused" : "Saturnus Actio pausado",
      action: isEnglish ? "Close overlay" : "Fechar menu",
    };
  }
  return {
    title: isEnglish ? "Something went wrong" : "Algo deu errado na interface",
    description: isEnglish
      ? "Your local configuration is safe. Reload the window to continue."
      : "Suas configurações locais estão seguras. Recarregue a janela para continuar.",
    action: isEnglish ? "Reload interface" : "Recarregar interface",
  };
}

/**
 * Lightweight local-only Error Boundary with zero external dependencies or telemetry.
 */
export class OrbitErrorBoundary extends Component<
  OrbitErrorBoundaryProps,
  OrbitErrorBoundaryState
> {
  state: OrbitErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): OrbitErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Local-first policy: never transmit crash telemetry externally.
  }

  private handleAction = () => {
    this.setState({ hasError: false });
    if (this.props.onRecover) {
      this.props.onRecover();
    } else if (typeof window !== "undefined") {
      window.location.reload();
    }
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const isEnglish =
      typeof document !== "undefined" &&
      document.documentElement.lang.toLowerCase().startsWith("en");
    const copy = getErrorBoundaryCopy(this.props.mode, isEnglish);

    if (this.props.mode === "overlay") {
      return (
        <div
          role="alert"
          style={{
            width: 420,
            height: 420,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 10,
            background: "transparent",
            color: "var(--orbit-on-bg)",
            fontFamily: "var(--font-ui)",
          }}
        >
          <div
            style={{
              padding: "12px 16px",
              borderRadius: 12,
              border: "1px solid var(--orbit-border)",
              background: "var(--orbit-surface)",
              textAlign: "center",
              display: "flex",
              flexDirection: "column",
              gap: 8,
            }}
          >
            <strong style={{ fontSize: 13 }}>{copy.title}</strong>
            <button
              type="button"
              onClick={this.handleAction}
              style={{
                padding: "6px 12px",
                borderRadius: 8,
                border: "1px solid var(--orbit-primary)",
                background: "var(--orbit-primary)",
                color: "var(--orbit-on-primary)",
                fontFamily: "var(--font-ui)",
                fontSize: 12,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              {copy.action}
            </button>
          </div>
        </div>
      );
    }

    return (
      <main
        role="alert"
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 24,
          background: "var(--orbit-bg)",
          color: "var(--orbit-on-bg)",
          fontFamily: "var(--font-ui)",
        }}
      >
        <div
          style={{
            maxWidth: 420,
            width: "100%",
            padding: 24,
            borderRadius: 16,
            border: "1px solid var(--orbit-border)",
            background: "var(--orbit-surface)",
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>{copy.title}</h1>
          <p style={{ margin: 0, fontSize: 13, color: "var(--orbit-secondary)", lineHeight: 1.5 }}>
            {copy.description}
          </p>
          <button
            type="button"
            onClick={this.handleAction}
            style={{
              alignSelf: "flex-start",
              padding: "8px 16px",
              borderRadius: 8,
              border: "1px solid var(--orbit-primary)",
              background: "var(--orbit-primary)",
              color: "var(--orbit-on-primary)",
              fontFamily: "var(--font-ui)",
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {copy.action}
          </button>
        </div>
      </main>
    );
  }
}
