export default function MemoryCard({ card, onClick }) {
    if (card.removed) return <div className="card empty" />;

    return (
        <div
            className={`card ${card.flipped ? "flipped" : ""} ${card.status}`}
            onClick={!card.flipped ? onClick : undefined}
        >
            <div className="card-inner">
                <div className="card-front" />
                <div className="card-back">{card.icon}</div>
            </div>
        </div>
    );
}