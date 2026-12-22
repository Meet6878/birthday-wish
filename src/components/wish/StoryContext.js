"use client";
import { createContext, useContext } from "react";

/** { gateOpen, openGate(), scrollToScene(id, options) } shared with every scene. */
export const StoryContext = createContext(null);

export function useStory() {
  const value = useContext(StoryContext);
  if (!value) throw new Error("useStory must be used inside <Story>");
  return value;
}
