import type { NavSection } from "./types";

export const SECTIONS: readonly NavSection[] = [
  { id: "home", label: "Home", icon: "home", firstPath: "/" },
  { id: "clients", label: "Clients", icon: "clients", firstPath: "/companies" },
  { id: "work", label: "Work", icon: "work", firstPath: "/tasks" },
  { id: "docs", label: "Documents", icon: "docs", firstPath: "/documents/vault" },
  { id: "money", label: "Money", icon: "money", firstPath: "/money/billing" },
  { id: "setup", label: "Setup", icon: "admin", firstPath: "/setup/users" },
];
