import { useEffect, useState } from "react";
import { bandRoomMm } from "@/lib/templates/sheets/band-room-mm";

const NONE = { top: 0, bottom: 0 };

// How much of the sheet the bands of a letterhead take, in millimetres from its edges, measured as html-to-pdf.ts does (band-room.ts). width: of the sheet, in pixels.
export function useBandRooms(header: string, footer: string, width: number): { top: number; bottom: number } {
  const [rooms, setRooms] = useState(NONE);
  useEffect(() => {
    let isGone = false;
    const measure = async (html: string) => {
      if (html === "") return 0;
      const host = document.createElement("div");
      host.style.cssText = "all:initial;position:fixed;left:0;top:0;visibility:hidden;pointer-events:none;width:" + width + "px";
      const root = host.attachShadow({ mode: "open" });
      root.innerHTML = "<div>" + html + "</div>";
      document.body.append(host);
      await Promise.all([document.fonts.ready, ...Array.from(root.querySelectorAll("img"), (image) => image.decode().catch(() => undefined))]);
      const { height } = root.firstElementChild!.getBoundingClientRect();
      host.remove();
      return bandRoomMm(height);
    };
    void Promise.all([measure(header), measure(footer)]).then(([top, bottom]) => isGone || setRooms((was) => (was.top === top && was.bottom === bottom ? was : { top, bottom })));
    return () => {
      isGone = true;
    };
  }, [header, footer, width]);
  return rooms;
}
