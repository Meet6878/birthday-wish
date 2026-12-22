"use client";
// The one particle canvas, fixed over the sky and under the scenes. Hidden in
// reduced motion (CSS), where no particles run at all.

import { memo, useEffect, useRef } from "react";

function ParticleCanvas({ engine }) {
  const ref = useRef(null);
  useEffect(() => {
    engine.attach(ref.current);
    return () => engine.detach();
  }, [engine]);
  return <canvas ref={ref} className="particles" aria-hidden="true" />;
}

export default memo(ParticleCanvas);
