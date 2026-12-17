import { useState, type MouseEvent, type ReactNode } from "react";
import type { DeveloperLanguage } from "../core/types";
import type { DeveloperLinkId } from "../core/developerLinks";
import { isTauriRuntime, openDeveloperLink } from "../core/platformAdapter";

interface OfficialLinkProps {
  destination: DeveloperLinkId;
  href: string;
  language: DeveloperLanguage;
  children: ReactNode;
}

export function OfficialLink({
  destination,
  href,
  language,
  children,
}: OfficialLinkProps) {
  const [error, setError] = useState<string | null>(null);

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!isTauriRuntime()) return;

    event.preventDefault();
    setError(null);
    void openDeveloperLink(destination).catch((reason: unknown) => {
      setError(reason instanceof Error ? reason.message : String(reason));
    });
  };

  return (
    <span className="developer-link-wrap">
      <a
        className="developer-link"
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={handleClick}
      >
        {children}
        <span aria-hidden="true">↗</span>
      </a>
      {error && (
        <span className="developer-link-error" role="alert">
          {language === "pt-BR"
            ? `Não foi possível abrir o link: ${error}`
            : `Could not open the link: ${error}`}
        </span>
      )}
    </span>
  );
}
