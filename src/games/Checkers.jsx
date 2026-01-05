import React, { useState, useEffect, useRef } from 'react';

const Checkers = () => {
  /* -------------------- STATE -------------------- */
  const ws = useRef(null);
  const [status, setStatus] = useState('connecting');
  const [board, setBoard] = useState(Array(64).fill('Unoccupied'));
  const [isYourTurn, setIsYourTurn] = useState(false);
  const [resultMessage, setResultMessage] = useState('');

  // move handling
  const [possibleMoves, setPossibleMoves] = useState([]); // array of CheckersMove roots
  const [selectedFrom, setSelectedFrom] = useState(null);
  const [playableFrom, setPlayableFrom] = useState(new Set());
  const [playableTo, setPlayableTo] = useState(new Set());
  
  const [nextSteps, setNextSteps] = useState(new Set());
  const [selectedMove, setSelectedMove] = useState(null);
  const [takenPath, setTakenPath] = useState(new Set());
  const [selectedIndex, setSelectedIndex] = useState(-1);

  /* -------------------- LIFECYCLE -------------------- */
  useEffect(() => {
    connect();
    return () => {
      if (ws.current) ws.current.close();
    };
  }, []);

  /* -------------------- WEBSOCKET -------------------- */
  function connect() {
    ws.current = new WebSocket('ws://109.237.45.118:8080/ws/');

    ws.current.onopen = () => {
      ws.current.send('CHECKERS');
    };

    ws.current.onmessage = (e) => handleMessage(e.data);
  }

  function handleMessage(message) {
    if (message === 'ENTER_QUEUE') {
      setStatus('queue');
      return;
    }

    if (message === 'START_GAME') {
      setStatus('playing');
      return;
    }

    if (message.startsWith('BOARD_STATE')) {
      const [, data] = message.split(';');
      if (data) setBoard(data.split(','));
      return;
    }

    if (message.startsWith('YOUR_TURN')) {
      setIsYourTurn(true);
      resetSelections();

      // Robust JSON extraction (server may append extra data or delimiters)
      // Server sends multiple root objects WITHOUT array brackets
      const jsonPayload = message.substring(message.indexOf(';') + 1);

      try {
        // Wrap in array brackets to make valid JSON
        const wrapped = `[${jsonPayload}]`;
        const moves = JSON.parse(wrapped);
        setPossibleMoves(moves);
        
        const newPlayableFrom = new Set();
        moves.forEach(m => collectPlayableFromHelper(m, newPlayableFrom));
        setPlayableFrom(newPlayableFrom);
      } catch (e) {
        console.error('Failed to parse YOUR_TURN moves:', e, jsonPayload);
      }
      return;
    }

    if (message === 'OPPONENT_TURN') {
      setIsYourTurn(false);
      resetSelections();
      return;
    }

    if (['YOU_WON', 'YOU_LOST', 'DRAW'].includes(message)) {
      setStatus('finished');
      setResultMessage(message.replace('_', ' '));
    }
  }

  /* -------------------- CLICK HANDLING -------------------- */
  function onCellClick(index) {
    if (!isYourTurn) return;

    if (takenPath.size <= 0 && !nextSteps.has(index)) {
      setSelectedMove(null);
      setNextSteps(new Set());
    } else {
      if (!nextSteps.has(index))
        return;

      const newTakenPath = new Set([...takenPath, index]);
      setTakenPath(newTakenPath);
      
      let moveCopy = selectedMove;
      for (let step of newTakenPath) {
        if (moveCopy.LeftPath?.CurrentSpot === step) {
          moveCopy = moveCopy.LeftPath;
        } else {
          moveCopy = moveCopy.RightPath;
        }
      }
      
      const newNextSteps = findNextSpotsHelper(moveCopy);
      setNextSteps(newNextSteps);
      
      if (newNextSteps.size <= 0) {
        let str = `MAKE_MOVE;${selectedIndex},${index}`;
        ws.current.send(str);
        setSelectedIndex(-1);
        setSelectedMove(null);
        setNextSteps(new Set());
        setTakenPath(new Set());
        return;
      }
    }

    if (selectedMove === null) {
      for (let move of possibleMoves) {
        if (move.CurrentSpot !== index)
          continue;

        setSelectedIndex(index);
        setSelectedMove(move);
        setNextSteps(findNextSpotsHelper(move));
        return;
      }
    }
  }

  function findNextSpotsHelper(move) {
    const spots = new Set();
    if (move.LeftPath !== null)
      spots.add(move.LeftPath.CurrentSpot);
    if (move.RightPath !== null)
      spots.add(move.RightPath.CurrentSpot);
    return spots;
  }

  /* -------------------- MOVE TREE TRAVERSAL -------------------- */
  function collectPlayableFromHelper(move, playableFromSet) {
    if (!move) return;
    playableFromSet.add(move.CurrentSpot);
  }

  function collectDestinations(move) {
    if (!move) return;
    playableTo.add(move.CurrentSpot);
    collectDestinations(move.LeftPath);
    collectDestinations(move.RightPath);
  }

  function resetSelections() {
    setSelectedFrom(null);
    setPlayableFrom(new Set());
    setPlayableTo(new Set());
    setPossibleMoves([]);
  }

  /* -------------------- UI HELPERS -------------------- */
  function cellClasses(index) {
    const row = Math.floor(index / 8);
    const col = index % 8;
    const dark = (row + col) % 2 === 1;

    return [
      dark ? 'bg-black' : 'bg-white',
      isPlayableIndex(index) && 'bg-green-600',
      nextSteps.has(index) && 'bg-yellow-600',
      selectedIndex === index && 'bg-red-600',
      isYourTurn ? 'cursor-pointer' : 'cursor-not-allowed'
    ].filter(Boolean).join(' ');
  }

  function isPlayableIndex(index) {
    for (let move of possibleMoves) {
      if (move.CurrentSpot !== index)
        continue;

      return true;
    }
    return false;
  }

  function pieceSymbol(cell) {
    switch (cell) {
      case 'PlayerOne': return '●';
      case 'PlayerOneCheckersKing': return '♔';
      case 'PlayerTwo': return '○';
      case 'PlayerTwoCheckersKing': return '♚';
      default: return '';
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-900 text-gray-100">
      <h1 className="text-3xl font-bold mb-4">Checkers</h1>

      {status === 'connecting' && <div className="text-gray-400">Connecting…</div>}
      {status === 'queue' && <div className="text-gray-400">Waiting for opponent…</div>}

      {status === 'finished' && (
        <div className="text-xl font-semibold">
          {resultMessage}
        </div>
      )}

      {status === 'playing' && (
        <div className="flex flex-col items-center">
          <div className={`mb-2 text-lg ${isYourTurn ? 'text-green-400' : 'text-red-400'}`}>
            {isYourTurn ? 'Your Turn' : "Opponent's Turn"}
          </div>

          <div className="grid grid-cols-8 border-4 border-gray-700 rounded-lg">
            {board.map((cell, index) => (
              <div
                key={index}
                onClick={() => onCellClick(index)}
                className={`w-16 h-16 flex items-center justify-center select-none ${cellClasses(index)}`}
              >
                {cell !== 'Unoccupied' && (
                  <span className="text-3xl">
                    {pieceSymbol(cell)}
                  </span>
                )}
              </div>
            ))}
          </div>

          {isYourTurn && (
            <div className="mt-3 text-sm text-gray-400">
              Click a highlighted piece, then a highlighted destination.
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Checkers;
