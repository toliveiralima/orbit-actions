import { useAppVersion } from "../core/useAppVersion";
import { useLanguage } from "../locales/LanguageContext";
import { SaturnusLogo } from "./SaturnusLogo";

/**
 * AboutPanel — Displays exclusively verified repository metadata from package.json,
 * LICENSE, DESIGN.md, and docs/STATUS.md.
 */
export function AboutPanel() {
  const { t } = useLanguage();
  const { version, error } = useAppVersion();

  return (
    <div className="settings-two-col">
      <section className="panel" aria-label={t.about.appInfoAria}>
        <div className="about-brand">
          <SaturnusLogo height={68} />
        </div>

        <div className="form-stack" style={{ gap: 10 }}>
          <div className="meta-inline">
            <strong>{t.about.versionLabel}:</strong>
            <span className="mono-tabular">v{version}</span>
          </div>
          <div className="meta-inline">
            <strong>{t.about.authorLabel}:</strong>
            <span>Thiago Oliveira Lima</span>
          </div>
          <div className="meta-inline">
            <strong>{t.about.licenseLabel}:</strong>
            <span>{t.about.licenseValue}</span>
          </div>
          <div className="meta-inline">
            <strong>{t.about.repoLabel}:</strong>
            <span className="mono-tabular">https://github.com/toliveiralima/orbit-actions</span>
          </div>
          <div className="meta-inline">
            <strong>{t.about.archLabel}:</strong>
            <span>Tauri v2 · Rust · React 19 · TypeScript · Windows 10/11 (x64)</span>
          </div>
          <div className="meta-inline">
            <strong>Design System:</strong>
            <span>{t.about.designSystemValue}</span>
          </div>
          {error && (
            <span className="developer-version-error" role="status">
              {`${t.about.versionErrorPrefix}${error}`}
            </span>
          )}
        </div>

        <hr className="hairline-divider" />

        <div className="notice">
          <span className="notice-title">{t.about.privacyTitle}</span>
          <span>{t.about.privacyBody}</span>
        </div>
      </section>

      <section className="panel" aria-label={t.about.identityAria}>
        <h2 className="panel-title">{t.about.visualIdentityTitle}</h2>
        <p className="panel-desc">{t.about.visualIdentityBody}</p>
        <div className="form-stack" style={{ gap: 6 }}>
          <span className="field-label">{t.about.ergonomicOrderTitle}</span>
          <span className="field-hint">{t.about.ergonomicOrderBody}</span>
        </div>
      </section>
    </div>
  );
}
