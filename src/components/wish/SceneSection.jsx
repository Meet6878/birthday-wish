// The reusable scene shell: a tall section with a sticky 100svh stage inside.
// Heights come from lib/story.js; reduced motion drops them in CSS (globals.css).
export default function SceneSection({ scene, label, children }) {
  return (
    <section
      data-scene={scene.id}
      data-mode={scene.mode}
      aria-label={label}
      className="scene"
      style={{ "--scene-h": `${scene.heightSvh}svh` }}
    >
      <div className="scene-stage">{children}</div>
    </section>
  );
}
