export type DeveloperLinkId =
  | "portfolio"
  | "github"
  | "email"
  | "linkedin"
  | "source"
  | "issues"
  | "license";

export const DEVELOPER_LINK_URLS: Record<DeveloperLinkId, string> = {
  portfolio: "https://toliveiralima.pages.dev/",
  github: "https://github.com/toliveiralima",
  email: "mailto:toliveiralima.dev@outlook.com",
  linkedin: "https://www.linkedin.com/in/thiagooliveiralima94/",
  source: "https://github.com/toliveiralima/orbit-actions",
  issues: "https://github.com/toliveiralima/orbit-actions/issues",
  license: "https://github.com/toliveiralima/orbit-actions/blob/main/LICENSE",
};
