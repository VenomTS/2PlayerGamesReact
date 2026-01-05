export default function TurnIndicator({ turn, winner }) {
    if (winner === "draw") {
        return <div className="draw-box">DRAW</div>;
    }

    if (winner) {
        return (
            <div className="arrow winner">
                {winner === "left" ? "<- WINNER!" : "WINNER! ->"}
            </div>
        );
    }

    return (
        <div className="arrow">
            {turn === "left" ? "< TURN" : "TURN >"}
        </div>
    );
}