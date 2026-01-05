import React, {useState, useEffect, useRef} from 'react';
import "../style.css";
import {navigate} from "../components/navigate";

export default function ReactionTimeDuel()
{
  const [gameState, setGameState] = useState("off");
  const [round, setRound] = useState(1);
  const [messageLeft, setMessageLeft] = useState("");
  const [messageRight, setMessageRight] = useState("");
  const [targetLeft, setTargetLeft] = useState(null);
  const [targetRight, setTargetRight] = useState(null);
  const [leftScore, setLeftScore] = useState(0);
  const [rightScore, setRightScore] = useState(0);

  const waitingForKey = useRef(false);

  const leftPlayerKeys = ["W", "A", "S", "D"];
  const rightPlayerKeys = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];

  useEffect(() => {
    const handleKey = (e) => {
      if (!waitingForKey.current) return;
      const key = e.key;
      if (key.toUpperCase() === targetLeft) {
        waitingForKey.current = false;
        setLeftScore((prev) => prev + 1);
        nextRound();
      } else if (key === targetRight) {
        waitingForKey.current = false;
        setRightScore((prev) => prev + 1);
        nextRound();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  });


  function StartGame()
  {
    setRound(1);
    setLeftScore(0);
    setRightScore(0);
    setMessageLeft("Starting");
    setMessageRight("Starting");
    setGameState("start");
    let count = 0;

    const timer = setInterval(() => {
      count++;
      if (count === 2)
      {
        clearInterval(timer);
        StartRound();
      }
    }, 1000);
  }

  function StartRound()
  {
    setMessageLeft("Get ready...");
    setMessageRight("Get ready...");

    const wait = Math.random() * 3000 + 7000;
    setTimeout(() => {
      const leftKey = leftPlayerKeys[Math.floor(Math.random() * 4)];
      const rightKey = rightPlayerKeys[Math.floor(Math.random() * 4)];
      setTargetLeft(leftKey);
      setTargetRight(rightKey);
      setMessageLeft(leftKey);
      setMessageRight(ArrowSymbol(rightKey));
      waitingForKey.current = true;
    }, wait);
  }

  function nextRound()
  {
    if (round >= 10)
    {
      setGameState("end");
      setMessageLeft("Finished");
      setMessageRight("Finished");
      return;
    }
    setRound(prev => prev + 1);
    waitingForKey.current = false;

    setTimeout(StartRound, 1000);
  }

  function ArrowSymbol(key)
  {
    const map = {
      ArrowUp: "↑",
      ArrowDown: "↓",
      ArrowLeft: "←",
      ArrowRight: "→"
    };
    return map[key];
  }

  return (
      <div className="min-h-screen bg-gradient-to-r from-pink-200 to-green-300 p-6">
      <h1>Reaction Time Duel</h1>
      <button
          onClick={() => navigate("local")}
          className="px-4 py-2 bg-red-500 text-white rounded-full">
        &lt; BACK
      </button>
      <h4>Instructions: One player uses WASD keys and the other uses arrow keys. Each player must press the correct key to score a point.
      The player who presses the correct key first scores a point. The player with the most points wins.</h4>

      {(gameState === "off" || gameState === "end") && (
        <button onClick={StartGame} className="RTDStartButton">
          {gameState === "end" ? "Play Again" : "Start"}
        </button>
      )}

      <div className="RTDScores">
        <p>Left Player: {leftScore}</p>
        <p>Right Player: {rightScore}</p>
        <p>Round: {round}/10</p>
      </div>

      <div className="Board">
        <div className="RTDPanelLeft">{messageLeft}</div>
        <div className="RTDPanelRight">{messageRight}</div>
      </div>

      {gameState === "end" && (
        <h2>
          Winner:{" "}
          {leftScore > rightScore ? "Left Player" :
            rightScore > leftScore ? "Right Player" :
              "Draw!"}
        </h2>
      )}
    </div>
  );
}