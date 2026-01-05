import Basket from "./Basket";
import FallingCandy from "./FallingCandy";

export default function PlayerField({ player, game }) {
    return (
        <div>
            <div className="text-center mb-2">
        <span className="inline-block px-6 py-1 rounded-full bg-purple-300 text-xl font-bold">
          {game.scores[player]}
        </span>
            </div>

            <div className={`relative w-[400px] h-[450px] 
        ${player === 0 ? "bg-blue-500" : "bg-purple-700"} 
        border-4 border-black`}>

                {game.items
                    .filter(i => i.player === player)
                    .map(i => (
                        <FallingCandy key={i.id} item={i} game={game} />
                    ))}

                <div className="absolute bottom-0 w-full h-4 bg-green-400" />

                <Basket player={player} />
            </div>
        </div>
    );
}