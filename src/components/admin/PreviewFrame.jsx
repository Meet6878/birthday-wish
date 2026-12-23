"use client";
// Inside the preview iframe: waits for the editor to send a PublicWish
// (same origin only), remounts the story with it and puts her back in the
// same scene. The editor's scene buttons arrive as jump messages.
// The story is built only while the frame has a size: on phones the preview
// tab is display:none, and GSAP measuring there moves word spans past their
// spaces ("Happybirthday"). Hidden again, it unmounts and remembers the scene.

import { useEffect, useMemo, useRef, useState } from "react";
import NightShell from "@/components/wish/NightShell";
import WishExperience from "@/components/wish/WishExperience";

export default function PreviewFrame() {
  const [shown, setShown] = useState({ wish: null, version: 0 });
  const [hasSize, setHasSize] = useState(false);
  const bridge = useRef(null);
  const restore = useRef(null);

  const preview = useMemo(
    () => ({
      connect(api) {
        bridge.current = api;
        const target = restore.current;
        restore.current = null;
        if (target) setTimeout(() => api.jump(target.id, target.local), 80);
        return () => {
          if (bridge.current === api) bridge.current = null;
        };
      },
    }),
    [],
  );

  useEffect(() => {
    const onMessage = (event) => {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      const { type, wish, scene, local } = event.data || {};
      if (type === "bw-preview:wish" && wish) {
        const where = bridge.current?.where();
        if (where) restore.current = { id: where.id, local: where.local };
        setShown((s) => ({ wish, version: s.version + 1 }));
      }
      if (type === "bw-preview:jump" && scene) bridge.current?.jump(scene, local ?? 0);
    };
    window.addEventListener("message", onMessage);
    window.parent.postMessage({ type: "bw-preview:ready" }, window.location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => {
    const check = () => {
      const sized = window.innerWidth > 0 && window.innerHeight > 0;
      if (!sized) {
        const where = bridge.current?.where();
        if (where) restore.current = { id: where.id, local: where.local };
      }
      setHasSize(sized);
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  if (!shown.wish || !hasSize) return <NightShell />;
  return <WishExperience key={shown.version} wish={shown.wish} preview={preview} />;
}
