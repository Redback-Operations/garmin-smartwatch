// Main navigation of the web app (WEB-19).
export type NavItem = {
  to: string;
  label: string;
  // Only highlight on this exact path, not on paths below it.
  end: boolean;
  // Also highlight on paths that start with this, such as a single run under /runs/.
  alsoActiveUnder?: string;
};

export const NAV_ITEMS: readonly NavItem[] = [
  { to: "/upload", label: "Upload", end: false },
  { to: "/", label: "Run review", end: true, alsoActiveUnder: "/runs/" },
  { to: "/runs", label: "Run history", end: true },
  { to: "/trends", label: "Trends", end: false },
];

// Whether a navigation link should be highlighted for the current path.
export function isNavItemActive(pathname: string, item: NavItem): boolean {
  if (pathname === item.to) return true;
  if (item.alsoActiveUnder && pathname.startsWith(item.alsoActiveUnder)) return true;
  if (item.end) return false;
  return pathname.startsWith(`${item.to}/`);
}
