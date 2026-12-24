"use client";

import { useEffect } from "react";

export function PrintOnLoad() {
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has("print")) return;

    let isCancelled = false;
    const picturesReady = [...document.images]
      .filter((image) => image.getClientRects().length > 0)
      .map((image) => image.decode().catch(() => undefined));
    Promise.all([document.fonts.ready, ...picturesReady]).then(() => {
      if (isCancelled) return;
      url.searchParams.delete("print");
      window.history.replaceState(null, "", url);
      window.print();
    });
    return () => {
      isCancelled = true;
    };
  }, []);

  return null;
}
