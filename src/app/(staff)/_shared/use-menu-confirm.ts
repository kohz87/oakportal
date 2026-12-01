"use client";

import { useContext } from "react";
import { MenuConfirmContext, type MenuConfirmApi } from "./menu-confirm-context";

// For the items of a ConfirmMenu: ask() closes the menu and shows the confirmation.
export function useMenuConfirm(): MenuConfirmApi {
  const api = useContext(MenuConfirmContext);
  if (!api) throw new Error("useMenuConfirm must be used inside <ConfirmMenu>");
  return api;
}
