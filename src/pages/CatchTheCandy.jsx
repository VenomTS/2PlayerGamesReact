import useCatchTheCandy from "../hooks/useCatchTheCandy";
import {navigate} from "../components/navigate";
import Basket from "../components/Basket";
import FallingBomb from "../components/FallingBomb"
import FallingCandy from "../components/FallingCandy"


export default function CatchTheCandy() {
    const {
        status,
        timeLeft,
        left,
        right,
        items,
        startGame
    } = useCatchTheCandy();

    return (
        <div className="min-h-screen bg-gradient-to-r from-purple-500 to-orange-400 p-6">

            <button
                onClick={() => navigate("local")}
                className="px-4 py-2 bg-red-500 text-white rounded-lg"
            >
                ← Back
            </button>

            <h1 className="text-4xl font-bold text-center text-white mt-4">
                Catch the Candy
            </h1>

            <p className="text-center text-white mt-2">
                ⏱️ {timeLeft}s
            </p>

            {status === "idle" && (
                <div className="text-center mt-6">
                    <button
                        onClick={startGame}
                        className="px-6 py-3 bg-green-500 text-white rounded-xl text-xl"
                    >
                        Start
                    </button>
                </div>
            )}

            <div className="grid grid-cols-2 gap-6 mt-8">

                {/* LEFT PLAYER */}
                <div className="relative bg-blue-500 h-[400px] border-4 border-black">
                    <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-white px-4 rounded-full">
                        {left.score}
                    </div>
                    <div className="absolute bottom-0 left-0 w-full h-4 bg-green-500" />

                    {items.left.map(item =>
                        item.type === "candy"
                            ? <FallingCandy key={item.id} {...item} />
                            : <FallingBomb key={item.id} {...item} />
                    )}

                    <Basket x={left.basketX} />
                </div>

                {/* RIGHT PLAYER */}
                <div className="relative bg-purple-600 h-[400px] border-4 border-black">
                    <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-white px-4 rounded-full">
                        {right.score}
                    </div>
                    <div className="absolute bottom-0 left-0 w-full h-4 bg-green-500" />

                    {items.right.map(item =>
                        item.type === "candy"
                            ? <FallingCandy key={item.id} {...item} />
                            : <FallingBomb key={item.id} {...item} />
                    )}

                    <Basket x={right.basketX} />
                </div>

            </div>

            {status === "finished" && (
                <div className="text-center text-4xl text-white mt-10">
                    {left.score === right.score && "Draw!"}
                    {left.score > right.score && "<- WINNER!"}
                    {right.score > left.score && "WINNER! ->"}
                </div>
            )}
        </div>
    );
}