import { isValidCustomIconDataUrl } from "../core/customIcon";
import type { ActionIconId } from "../core/types";

interface ActionIconProps {
  id: ActionIconId;
  size?: number;
  /** Optional validated local data URL for a user-uploaded custom icon. */
  customIconDataUrl?: string;
}

/**
 * Local 100% offline functional SVG icons + safe custom uploaded image renderer.
 * Preserves conventional desktop metaphors (never replaced by esoteric symbols).
 */
export function ActionIcon({ id, size = 20, customIconDataUrl }: ActionIconProps) {
  if (customIconDataUrl && isValidCustomIconDataUrl(customIconDataUrl)) {
    return (
      <img
        src={customIconDataUrl}
        alt=""
        aria-hidden="true"
        width={size}
        height={size}
        draggable={false}
        className="orbit-custom-icon-img"
        style={{ width: size, height: size }}
      />
    );
  }

  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.75,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  switch (id) {
    case "copy":
      return (
        <svg {...common}>
          <rect x="9" y="9" width="11" height="11" rx="2" />
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
        </svg>
      );
    case "open-link":
      return (
        <svg {...common}>
          <path d="M14 4h6v6" />
          <path d="M10 14 20 4" />
          <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
        </svg>
      );
    case "capture":
      return (
        <svg {...common}>
          <path d="M4 8V6a2 2 0 0 1 2-2h2" />
          <path d="M16 4h2a2 2 0 0 1 2 2v2" />
          <path d="M20 16v2a2 2 0 0 1-2 2h-2" />
          <path d="M8 20H6a2 2 0 0 1-2-2v-2" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
    case "new-note":
      return (
        <svg {...common}>
          <path d="M12 5v14" />
          <path d="M5 12h14" />
        </svg>
      );
    case "folder":
      return (
        <svg {...common}>
          <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
        </svg>
      );
    case "paste":
      return (
        <svg {...common}>
          <rect x="8" y="2" width="8" height="4" rx="1" />
          <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
          <path d="M9 12h6" />
          <path d="M9 16h4" />
        </svg>
      );
    case "search":
      return (
        <svg {...common}>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
      );
    case "undo":
      return (
        <svg {...common}>
          <path d="M9 14 4 9l5-5" />
          <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
        </svg>
      );
    case "globe":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18" />
          <path d="M12 3a14 14 0 0 1 0 18" />
          <path d="M12 3a14 14 0 0 0 0 18" />
        </svg>
      );
    case "keyboard":
      return (
        <svg {...common}>
          <rect x="2" y="6" width="20" height="12" rx="2" />
          <path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01" />
          <path d="M8 14h8" />
        </svg>
      );
    case "terminal":
      return (
        <svg {...common}>
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="m7 9 3 3-3 3" />
          <path d="M13 15h4" />
        </svg>
      );
    case "settings":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3" />
          <path d="M12 3v2M12 19v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M3 12h2M19 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      );
    case "file":
      return (
        <svg {...common}>
          <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" />
          <path d="M14 3v5h5" />
        </svg>
      );
    case "bookmark":
      return (
        <svg {...common}>
          <path d="M6 4h12a1 1 0 0 1 1 1v16l-7-4-7 4V5a1 1 0 0 1 1-1Z" />
        </svg>
      );
    case "bolt":
      return (
        <svg {...common}>
          <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />
        </svg>
      );
    case "camera":
      return (
        <svg {...common}>
          <path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" />
          <circle cx="12" cy="14" r="3" />
        </svg>
      );
    case "lock":
      return (
        <svg {...common}>
          <rect x="5" y="11" width="14" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
      );
    case "code":
      return (
        <svg {...common}>
          <path d="m8 7-5 5 5 5" />
          <path d="m16 7 5 5-5 5" />
          <path d="m14 4-4 16" />
        </svg>
      );
    case "mail":
      return (
        <svg {...common}>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m3 7 9 6 9-6" />
        </svg>
      );
    case "calendar":
      return (
        <svg {...common}>
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M16 3v4M8 3v4M3 10h18" />
        </svg>
      );
    case "volume":
      return (
        <svg {...common}>
          <path d="M11 5 6 9H3v6h3l5 4V5Z" />
          <path d="M15.5 8.5a5 5 0 0 1 0 7" />
          <path d="M18.5 5.5a9 9 0 0 1 0 13" />
        </svg>
      );
    case "home":
      return (
        <svg {...common}>
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5 9.5V20h14V9.5" />
          <path d="M9.5 20v-6h5v6" />
        </svg>
      );
    case "window":
      return (
        <svg {...common}>
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M3 9h18" />
          <path d="M7 6.5h.01M10 6.5h.01" />
        </svg>
      );
    case "download":
      return (
        <svg {...common}>
          <path d="M12 4v11" />
          <path d="m7.5 11.5 4.5 4.5 4.5-4.5" />
          <path d="M4 19h16" />
        </svg>
      );
    case "empty":
      return (
        <svg {...common}>
          <path d="M12 6v12" />
          <path d="M6 12h12" />
        </svg>
      );
  }
}

export const AVAILABLE_ACTION_ICONS: readonly {
  id: ActionIconId;
  label: string;
  keywords: string;
}[] = [
  { id: "copy", label: "Copiar", keywords: "copy clipboard duplicar" },
  { id: "paste", label: "Colar", keywords: "paste clipboard colar" },
  { id: "undo", label: "Desfazer", keywords: "undo voltar ctrl z" },
  { id: "search", label: "Buscar", keywords: "search lupa procurar localizar" },
  { id: "capture", label: "Capturar", keywords: "capture print screenshot recorte" },
  { id: "new-note", label: "Nova nota", keywords: "nota adicionar criar mais" },
  { id: "folder", label: "Pasta", keywords: "folder diretorio explorer downloads" },
  { id: "open-link", label: "Abrir link", keywords: "link externo url abrir" },
  { id: "globe", label: "Navegador", keywords: "web internet browser site" },
  { id: "keyboard", label: "Atalho", keywords: "teclado shortcut tecla" },
  { id: "terminal", label: "Comando", keywords: "console shell prompt powershell" },
  { id: "code", label: "Código", keywords: "dev ide programar script" },
  { id: "file", label: "Arquivo", keywords: "documento texto pdf" },
  { id: "bookmark", label: "Favorito", keywords: "salvar marcador estrela" },
  { id: "bolt", label: "Ação rápida", keywords: "raio macro automacao" },
  { id: "camera", label: "Câmera", keywords: "foto imagem captura" },
  { id: "mail", label: "E-mail", keywords: "mensagem correio inbox" },
  { id: "calendar", label: "Agenda", keywords: "calendario data reuniao" },
  { id: "volume", label: "Áudio", keywords: "som musica midia volume" },
  { id: "home", label: "Início", keywords: "casa home principal" },
  { id: "window", label: "Janela", keywords: "app desktop tela janela" },
  { id: "download", label: "Download", keywords: "baixar salvar downloads arquivo" },
  { id: "settings", label: "Ferramenta", keywords: "config engrenagem sistema" },
  { id: "lock", label: "Protegido", keywords: "cadeado bloquear seguranca" },
  { id: "empty", label: "Posição livre", keywords: "vazio livre" },
];
