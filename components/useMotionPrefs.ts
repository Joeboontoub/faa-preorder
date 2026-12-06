"use client";

import { useSyncExternalStore } from "react";

function subscribe(query: string) {
  return (onChange: () => void) => {
    const mq = window.matchMedia(query);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  };
}

const reduceQuery = "(prefers-reduced-motion: reduce)";
const subscribeReduce = subscribe(reduceQuery);

/** True when the visitor asked the OS for less motion. False during prerender. */
export function useReducedMotion() {
  return useSyncExternalStore(
    subscribeReduce,
    () => window.matchMedia(reduceQuery).matches,
    () => false,
  );
}

let webgl: boolean | undefined;
const noop = () => () => {};

/** True when the browser can create a WebGL context. False during prerender. */
export function useWebGL() {
  return useSyncExternalStore(
    noop,
    () => {
      if (webgl === undefined) {
        try {
          const c = document.createElement("canvas");
          webgl = Boolean(c.getContext("webgl2") ?? c.getContext("webgl"));
        } catch {
          webgl = false;
        }
      }
      return webgl;
    },
    () => false,
  );
}
