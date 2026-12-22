"use client";
import { createContext, useContext } from "react";

/**
 * Shared with every scene: { gateOpen, openGate(), scrollToScene(id, options),
 * scrollToLocal(id, local, options), autoSunrise(), sound, particles,
 * registerProbe(name, read) }.
 */
export const StoryContext = createContext(null);

export function useStory() {
  const value = useContext(StoryContext);
  if (!value) throw new Error("useStory must be used inside <Story>");
  return value;
}
