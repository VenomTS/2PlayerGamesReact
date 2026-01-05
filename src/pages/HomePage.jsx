import React from "react";
import {navigate} from "../components/navigate";

export default function HomePage() {
    const openPage = (page) => {
        window.open(`/?page=${page}`, "_blank");
    };

    return (
        <div className="min-h-screen flex flex-col items-center justify-center
                    bg-gradient-to-r from-purple-500 via-blue-500 to-green-500">

            <h1 className="text-5xl font-bold text-gray-200 drop-shadow-lg mb-4">
                WELCOME TO TWO-PLAYER GAMES!
            </h1>

            <p className="text-xl text-black font-semibold mb-12">
                Select your game type
            </p>

            <div className="flex gap-24">
                <button onClick={() => navigate("local")}
                    className="w-56 h-56 bg-purple-400 rounded-3xl
                 flex flex-col items-center justify-center
                 hover:scale-105 transition-transform shadow-xl">
                    LOCAL
                </button>
                <button onClick={() => navigate("online")}
                        className="w-56 h-56 bg-purple-400 rounded-3xl
                 flex flex-col items-center justify-center
                 hover:scale-105 transition-transform shadow-xl">
                    ONLINE
                </button>
            </div>
        </div>
    );
}