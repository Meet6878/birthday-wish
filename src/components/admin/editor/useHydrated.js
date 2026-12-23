"use client";
// True only in the browser after hydration, for values the server cannot know
// the same way (the reader's time zone, the browser's zone list).

import { useSyncExternalStore } from "react";

const noop = () => () => {};
export const useHydrated = () => useSyncExternalStore(noop, () => true, () => false);
