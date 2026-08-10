import {
  Sparkles,
  BarChart3,
  Target,
  ArrowLeftRight,
  Brain,
  Settings,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Shown in the mobile bottom nav (5 primary destinations). */
  mobile?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { label: "Panel", href: "/panel", icon: BarChart3, mobile: true },
  { label: "Novus", href: "/", icon: Sparkles, mobile: true },
  { label: "Metas", href: "/metas", icon: Target, mobile: true },
  { label: "Movimientos", href: "/movimientos", icon: ArrowLeftRight, mobile: true },
  { label: "Memoria", href: "/memoria", icon: Brain },
  { label: "Ajustes", href: "/ajustes", icon: Settings, mobile: true },
];

/* Negocio and Conexiones were listed here while their routes were empty
   scaffolds, so every click landed on a dead end. Both are deferred in
   blueprints/mvp-scope.md -- Business OS and the integrations are future
   scope -- so they are out of the navigation until they exist. A
   destination that goes nowhere costs more than a missing one. */
