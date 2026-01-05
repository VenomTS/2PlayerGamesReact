import {navigate} from "../components/navigate";

export default function LocalGamesList() {
    return (
        <div className="min-h-screen bg-gradient-to-r from-blue-700 to-green-600 p-8">
            <button
                onClick={() => navigate("home")}
                className="px-4 py-2 bg-red-500 text-white rounded-full">
                &lt; BACK
            </button>

            <h2 className="text-3xl font-bold mb-6">Local Games</h2>

            <div className="flex gap-6">
                <button
                    onClick={() => navigate("reaction")}
                    className="w-64 py-4 text-xl bg-purple-500 text-white rounded-xl">
                    Reaction Time Duel
                </button>
                <button
                    onClick={() => navigate("candy")}
                    className="w-64 py-4 text-xl bg-pink-500 text-white rounded-xl">
                    Catch the Candy
                </button>
                <button
                    onClick={() => navigate("memory")}
                    className="w-64 py-4 text-xl bg-cyan-500 text-white rounded-xl">
                    Memory Game
                </button>
                <button
                    onClick={() => navigate("bomber")}
                    className="w-64 py-4 text-xl bg-orange-400 text-white rounded-xl">
                    Bomber Man
                </button>
            </div>
        </div>
    );
}