import developerWordmark from "../assets/brand/toliveiralima-wordmark-transparent.svg";
import { DEVELOPER_LINK_URLS, type DeveloperLinkId } from "../core/developerLinks";
import type { DeveloperLanguage } from "../core/types";
import { useAppVersion } from "../core/useAppVersion";
import { OfficialLink } from "./OfficialLink";
import { OrbitBrandLogo } from "./OrbitBrandLogo";

interface DeveloperPanelProps {
  language: DeveloperLanguage;
  onLanguageChange: (language: DeveloperLanguage) => void;
}

const COPY = {
  "pt-BR": {
    description:
      "Desenvolvedor independente que conecta engenharia de software, experiência industrial, automação e projetos de código aberto — criando software prático para resolver problemas reais.",
    role: "Desenvolvedor do Orbit Actions",
    links: "Links oficiais",
    portfolio: "Portfólio",
    github: "GitHub",
    email: "E-mail",
    linkedin: "LinkedIn",
    version: "Versão",
    source: "Código-fonte",
    issues: "Reportar problema",
    license: "Licença Apache-2.0",
    language: "Idioma desta página",
    versionError: "Não foi possível consultar a versão do aplicativo",
  },
  "en-US": {
    description:
      "Independent developer bridging software engineering, industrial experience, automation, and open source projects — building practical software for real-world problems.",
    role: "Developer of Orbit Actions",
    links: "Official links",
    portfolio: "Portfolio",
    github: "GitHub",
    email: "Email",
    linkedin: "LinkedIn",
    version: "Version",
    source: "Source code",
    issues: "Report an issue",
    license: "Apache-2.0 license",
    language: "Page language",
    versionError: "Could not read the application version",
  },
} as const;

export function DeveloperPanel({ language, onLanguageChange }: DeveloperPanelProps) {
  const copy = COPY[language];
  const { version, error } = useAppVersion();

  const renderLink = (id: DeveloperLinkId) => (
    <OfficialLink key={id} destination={id} href={DEVELOPER_LINK_URLS[id]} language={language}>
      {copy[id]}
    </OfficialLink>
  );

  return (
    <div className="developer-page" lang={language}>
      <div className="developer-language" role="group" aria-label={copy.language}>
        <span>{copy.language}</span>
        <div className="segmented">
          <button
            type="button"
            className="segmented-btn"
            aria-pressed={language === "pt-BR"}
            onClick={() => onLanguageChange("pt-BR")}
          >
            PT-BR
          </button>
          <button
            type="button"
            className="segmented-btn"
            aria-pressed={language === "en-US"}
            onClick={() => onLanguageChange("en-US")}
          >
            EN
          </button>
        </div>
      </div>

      <section className="developer-identity" aria-labelledby="developer-name">
        <img className="developer-wordmark" src={developerWordmark} alt="toliveiralima.dev" draggable={false} />
        <h2 className="developer-name" id="developer-name">Thiago Oliveira Lima</h2>
        <p className="developer-role">{copy.role}</p>
        <p className="developer-bio">{copy.description}</p>
        <nav className="developer-links" aria-label={copy.links}>
          {renderLink("portfolio")}
          {renderLink("github")}
          {renderLink("linkedin")}
          {renderLink("email")}
        </nav>
      </section>

      <section className="developer-project" aria-labelledby="developer-project-title">
        <h2 id="developer-project-title">
          <OrbitBrandLogo height={80} />
        </h2>
        <div>
          <p className="developer-project-meta">
            {copy.version} <span className="mono-tabular">v{version}</span>
          </p>
          {error && <p className="developer-version-error" role="status">{copy.versionError}</p>}
          <div className="developer-links">
            {renderLink("source")}
            {renderLink("issues")}
            {renderLink("license")}
          </div>
        </div>
      </section>

      <footer className="developer-footer">© Thiago Oliveira Lima</footer>
    </div>
  );
}
