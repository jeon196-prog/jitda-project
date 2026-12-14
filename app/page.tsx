export default function Home() {
  return (
    <main className="game-shell">
      <iframe
        className="game-frame"
        title="문명정원 — 나의 작은 나라"
        src="/game/index.html"
        allow="autoplay; clipboard-write; fullscreen"
        allowFullScreen
      />
    </main>
  );
}
