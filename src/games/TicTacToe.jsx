import React, { useState, useEffect, useRef } from 'react';

const TicTacToe = () => {
  const WS_URL = 'ws://109.237.45.118:8080/ws/';

  const socket = useRef(null);
  const [status, setStatus] = useState('connecting');
  const [statusMessage, setStatusMessage] = useState('');
  const [board, setBoard] = useState(Array(9).fill('Unoccupied'));
  const [availableMoves, setAvailableMoves] = useState([]);
  const [myTurn, setMyTurn] = useState(false);

  function connect() {
    socket.current = new WebSocket(WS_URL);

    socket.current.onopen = () => {
      socket.current.send('TIC_TAC_TOE');
    };

    socket.current.onmessage = (event) => {
      handleMessage(event.data);
    };

    socket.current.onclose = () => {
      setStatus('ended');
      setStatusMessage('Disconnected');
    };
  }

  function handleMessage(message) {
    if (message === 'ENTER_QUEUE') {
      setStatus('queue');
    }
    else if (message === 'START_GAME') {
      setStatus('playing');
      setBoard(Array(9).fill('Unoccupied'));
      setStatusMessage('Game started');
    }
    else if (message.startsWith('BOARD_STATE')) {
      const parts = message.split(';');
      if (parts[1]) setBoard(parts[1].split(','));
    }
    else if (message.startsWith('YOUR_TURN')) {
      setMyTurn(true);
      const parts = message.split(';');
      setAvailableMoves(parts[1]
        ? parts[1].split(',').map(n => parseInt(n))
        : []);
      setStatusMessage('Your turn');
    }
    else if (message === 'OPPONENT_TURN') {
      setMyTurn(false);
      setAvailableMoves([]);
      setStatusMessage("Opponent's turn");
    }
    else if (message === 'YOU_WON') {
      setStatus('ended');
      setStatusMessage('You won 🎉');
    }
    else if (message === 'YOU_LOST') {
      setStatus('ended');
      setStatusMessage('You lost');
    }
    else if (message === 'DRAW') {
      setStatus('ended');
      setStatusMessage('Draw');
    }
  }

  function canPlay(index) {
    return (
      status === 'playing' &&
      myTurn &&
      availableMoves.includes(index) &&
      board[index] === 'Unoccupied'
    );
  }

  function makeMove(index) {
    if (!canPlay(index)) return;
    socket.current.send(`MAKE_MOVE;${index}`);
    setMyTurn(false);
    setAvailableMoves([]);
    setStatusMessage("Opponent's turn");
  }

  function renderCell(value) {
    if (value === 'PlayerOne') return '✕';
    if (value === 'PlayerTwo') return '◯';
    return '';
  }

  useEffect(() => {
    connect();
    return () => {
      if (socket.current) socket.current.close();
    };
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600">
      <div className="bg-white rounded-2xl shadow-2xl p-8 w-[420px]">
        <h1 className="text-4xl font-extrabold text-center mb-2">Tic Tac Toe</h1>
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

            <div className="grid grid-cols-3 gap-3">
              {[...Array(9)].map((_, i) => (
                <button
                  key={i}
                  onClick={() => makeMove(i)}
                  disabled={!canPlay(i)}
                  className={`w-24 h-24 flex items-center justify-center rounded-xl border-2 text-4xl font-extrabold transition-all ${
                    board[i] === 'PlayerOne' ? 'text-indigo-600 border-indigo-400' : ''
                  } ${
                    board[i] === 'PlayerTwo' ? 'text-pink-600 border-pink-400' : ''
                  } ${
                    canPlay(i)
                      ? 'hover:scale-105 hover:shadow-lg hover:border-indigo-500 cursor-pointer'
                      : 'bg-gray-100 cursor-not-allowed'
                  }`}
                >
                  {renderCell(board[i])}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TicTacToe;
