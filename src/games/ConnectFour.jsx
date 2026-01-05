import React, { useState, useEffect, useRef, useMemo } from 'react';

const ConnectFour = () => {
  const WS_URL = 'ws://109.237.45.118:8080/ws/';

  const socket = useRef(null);
  const [status, setStatus] = useState('connecting');
  const [statusMessage, setStatusMessage] = useState('');
  const [board, setBoard] = useState(Array(42).fill('Unoccupied'));
  const [legalMoves, setLegalMoves] = useState([]);
  const [myTurn, setMyTurn] = useState(false);

  // Precompute 1D array mapping row-major display (top-left) to server index (bottom-left=0)
  const boardGrid = useMemo(() => {
    const grid = [];
    for (let row = 5; row >= 0; row--) {
      for (let col = 0; col < 7; col++) {
        grid.push(row * 7 + col);
      }
    }
    return grid;
  }, []);

  function connect() {
    socket.current = new WebSocket(WS_URL);
    socket.current.onopen = () => socket.current.send('CONNECT_FOUR');
    socket.current.onmessage = (event) => handleMessage(event.data);
    socket.current.onclose = () => {
      setStatus('ended');
      setStatusMessage('Disconnected');
    };
  }

  function handleMessage(message) {
    if (message === 'ENTER_QUEUE') {
      setStatus('queue');
    } else if (message === 'START_GAME') {
      setStatus('playing');
      setBoard(Array(42).fill('Unoccupied'));
      setStatusMessage('Game started');
    } else if (message.startsWith('BOARD_STATE')) {
      const parts = message.split(';');
      if (parts[1]) setBoard(parts[1].split(','));
    } else if (message.startsWith('YOUR_TURN')) {
      setMyTurn(true);
      const parts = message.split(';');
      setLegalMoves(parts[1] ? parts[1].split(',').map(n => parseInt(n)) : []);
      setStatusMessage('Your turn');
    } else if (message === 'OPPONENT_TURN') {
      setMyTurn(false);
      setLegalMoves([]);
      setStatusMessage("Opponent's turn");
    } else if (message === 'YOU_WON') {
      setStatus('ended');
      setStatusMessage('You won 🎉');
    } else if (message === 'YOU_LOST') {
      setStatus('ended');
      setStatusMessage('You lost');
    } else if (message === 'DRAW') {
      setStatus('ended');
      setStatusMessage('Draw');
    }
  }

  function isLegalMove(column) {
    return myTurn && legalMoves.includes(column);
  }

  function handleClick(displayIndex) {
    const column = displayIndex % 7;
    if (!isLegalMove(column)) return;
    socket.current.send(`MAKE_MOVE;${column}`);
    setMyTurn(false);
    setLegalMoves([]);
    setStatusMessage("Opponent's turn");
  }

  function renderCell(value) {
    if (value === 'PlayerOne') return '🔴';
    if (value === 'PlayerTwo') return '🟡';
    return '';
  }

  function getCellClass(serverIndex) {
    const value = board[serverIndex];
    if (value === 'PlayerOne') return 'text-red-600 border-red-400';
    if (value === 'PlayerTwo') return 'text-yellow-600 border-yellow-400';
    return 'border-gray-300 bg-white';
  }

  useEffect(() => {
    connect();
    return () => { 
      if (socket.current) socket.current.close(); 
    };
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-500 via-purple-600 to-pink-500">
      <div className="bg-white rounded-2xl shadow-2xl p-8 w-[480px]">
        <h1 className="text-4xl font-extrabold text-center mb-2">Connect 4</h1>
        <p className="text-center text-gray-500 mb-6">Real-time multiplayer</p>

        {status === 'connecting' && <div className="text-center text-lg">Connecting to server…</div>}
        {status === 'queue' && <div className="text-center text-lg">Waiting for opponent…</div>}

        {(status === 'playing' || status === 'ended') && (
          <div className="flex flex-col items-center">
            <div
              className={`mb-6 px-4 py-2 rounded-full text-sm font-semibold ${
                myTurn ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
              }`}
            >
              {statusMessage}
            </div>

            <div className="grid grid-rows-6 grid-cols-7 gap-2">
              {boardGrid.map((serverIndex, index) => (
                <button
                  key={serverIndex}
                  onClick={() => handleClick(index)}
                  disabled={!isLegalMove(index % 7) || status !== 'playing'}
                  className={`w-12 h-12 rounded-full border-2 text-xl flex items-center justify-center transition-all ${
                    getCellClass(serverIndex)
                  } ${
                    isLegalMove(index % 7) && status === 'playing' 
                      ? 'hover:scale-105 hover:shadow-lg cursor-pointer' 
                      : 'bg-gray-100 cursor-not-allowed'
                  }`}
                >
                  {renderCell(board[serverIndex])}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ConnectFour;
