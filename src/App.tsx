import HomePage from "./pages/HomePage"
import LocalGamesList from "./pages/LocalGamesList";
import OnlineGamesList from "./pages/OnlineGamesList";
import ReactionTimeDuel from "./games/ReactionTimeDuel";
import CatchTheCandy from "./pages/CatchTheCandy";
import usePage from "./hooks/useReactionTimeDuel";
import MemoryGame from "./pages/MemoryGame";
import BomberMan from "./games/BomberMan";
import TicTacToe from "./games/TicTacToe";
import ConnectFour from "./games/ConnectFour";
import Checkers from "./games/Checkers";
//Ovdje importaj game files kao Å¡to sam ja iznad

export default function App() {
    const page = usePage();
    if (page === "local") return <LocalGamesList />;
    if (page === "online") return <OnlineGamesList />;
    if (page === "candy") return <CatchTheCandy />;
    if (page === "reaction") return <ReactionTimeDuel />;
    if (page === "home") return <HomePage />;
    if (page === "memory") return <MemoryGame />;
    if (page === "bomber") return <BomberMan />;
    if (page === "tic-tac-toe") return <TicTacToe />;
    if (page === "connect4") return <ConnectFour />;
    if (page === "checkers") return <Checkers />;

    return <HomePage />;
}