import {navigate} from "../components/navigate";

export default function OnlineGamesList() {
    return (
        <div className="min-h-screen bg-gradient-to-r from-yellow-300 to-green-400 p-8">
            <button
                onClick={() => navigate("")}
                className="px-4 py-2 bg-red-500 text-white rounded-full">
                &lt; BACK
            </button>

            <h2 className="text-3xl font-bold mb-6">Online Games</h2>

            <button
                onClick={() => navigate("tic-tac-toe")}
                className="w-64 py-4 text-xl bg-purple-500 text-white rounded-xl">
                Tic-Tac-Toe
            </button>
            <button
                onClick={() => navigate("connect4")}
                className="w-64 py-4 text-xl bg-orange-600 text-white rounded-xl">
                Connect 4
            </button>
            <button
                onClick={() => navigate("checkers")}
                className="w-64 py-4 text-xl bg-blue-300 text-white rounded-xl">
                Checkers
            </button>
        </div>
    );
}