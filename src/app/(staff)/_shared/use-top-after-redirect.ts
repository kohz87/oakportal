import { useEffect, useRef } from "react";

// Opens the next page at its top when a form's action leads to it with redirect(): Next puts that page in the place of the form and leaves the window scrolled where the form's button was. pending: the form
// is on its way. A form that goes for another reason, or a page opened at a place in it (#), is left alone.
export function useTopAfterRedirect(pending: boolean): void {
  const isSent = useRef(false);
  useEffect(() => {
    isSent.current = pending;
  }, [pending]);
  useEffect(() => {
    const from = window.location.pathname;
    return () => {
      if (isSent.current && window.location.pathname !== from && !window.location.hash) window.scrollTo(0, 0);
    };
  }, []);
}
