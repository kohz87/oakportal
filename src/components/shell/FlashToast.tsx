"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useToast } from "@/components/ui";
import { FLASH_COOKIE } from "@/lib/ui/flash-cookie";
import { readFlashText } from "@/lib/ui/read-flash-text";

const LOOK_EVERY_MS = 400;

// Shows the message a save left behind before it sent the person to another page ("Company created"), once, then clears it.
// It looks when the page changes and then every moment, because a save can send the person back to the page they are on
// (no page change), and the shell stays mounted while the pages inside it change.
export function FlashToast() {
  const pathname = usePathname();
  const { toast } = useToast();
  useEffect(() => {
    const look = () => {
      const text = readFlashText(document.cookie);
      if (!text) return;
      document.cookie = FLASH_COOKIE + "=; Max-Age=0; path=/";
      toast(text);
    };
    look();
    const timer = window.setInterval(look, LOOK_EVERY_MS);
    return () => window.clearInterval(timer);
  }, [pathname, toast]);
  return null;
}
