"use client";
import { useEffect } from "react";

/** Scrolls the matchday chip bar (and optionally the page) to the current matchday on load. */
export function ScrollToCurrent({ id }: { id: string }) {
  useEffect(() => {
    if (window.location.hash) return;
    const chip = document.getElementById(`chip-${id}`);
    chip?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [id]);
  return null;
}
