import { useMemoryGame } from "../hooks/useMemoryGame";
import MemoryCard from "../components/MemoryCard";
import TurnIndicator from "../components/TurnIndicator";
import {navigate} from "../components/navigate";
//THIS SITE REQUIRED ADDITIONAL CSS CODE IN STYLE.CSS DUE TO CARD HANDLING

export default function MemoryGame() {
    const { cards, turn, scores, winner, handleFlip } = useMemoryGame();

    return (
        <div className="min-h-screen bg-gradient-to-r from-purple-500 to-blue-400 p-6">
            <button
                onClick={() => navigate("local")}
                className="px-4 py-2 bg-red-500 text-white rounded-full">
                &lt; BACK
            </button>

            <header className="memory-header">
                <h1>MEMORY GAME</h1>
                <p>Find the matching pairs to win</p>
            </header>

            <div className="score-bar">
                <div className="score">{scores.left}</div>
                <TurnIndicator turn={turn} winner={winner} />
                <div className="score">{scores.right}</div>
            </div>

            <div className="memory-grid">
                {cards.map(card => (
                    <MemoryCard
                        key={card.id}
                        card={card}
                        onClick={() => handleFlip(card.id)}
                    />
                ))}
            </div>
        </div>
    );
}