type AllDisplayProps = {
  onStartMining: () => void;
};

export default function AllDisplay({ onStartMining }: AllDisplayProps) {
  return (
    <main className="allDisplay" aria-label="Space mining modes">
      <button className="allDisplayButton" type="button">
        <span aria-hidden="true">ℹ️</span>
        <span>Info</span>
      </button>
      <button className="allDisplayButton" type="button">
        <span aria-hidden="true">👑</span>
        <span>Boss Mining</span>
      </button>
      <button className="allDisplayButton" type="button" onClick={onStartMining}>
        <span aria-hidden="true">⛏️</span>
        <span>Mining</span>
      </button>
      <button className="allDisplayButton" type="button">
        <span aria-hidden="true">🛒</span>
        <span>Shop</span>
      </button>

    </main>
  );
}