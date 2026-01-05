import { useEffect, useRef, useState } from "react";

export default function useCatchTheCandy() {
    const [status, setStatus] = useState("idle");
    const [timeLeft, setTimeLeft] = useState(60);

    const [left, setLeft] = useState({ score: 0, basketX: 50 });
    const [right, setRight] = useState({ score: 0, basketX: 50 });

    const [items, setItems] = useState({ left: [], right: [] });
    const candyCount = useRef(0);

    function startGame()
    {
        setStatus("playing");
        setTimeLeft(60);
        setItems({ left: [], right: [] });
        setLeft({ score: 0, basketX: 50 });
        setRight({ score: 0, basketX: 50 });
        candyCount.current = 0;
    }

    //TIMER
    useEffect(() => {
        if (status !== "playing") return;

        const timer = setInterval(() => {
            setTimeLeft(t => {
                if (t <= 1) {
                    setStatus("finished");
                    return 0;
                }
                return t - 1;
            });
        }, 1000);

        return () => clearInterval(timer);
    }, [status]);

    useEffect(() => {
        if (status !== "playing") return;

        const spawn = () => {
            const side = Math.random() < 0.5 ? "left" : "right";
            const isBomb =
                candyCount.current >= 5 && Math.random() < 0.3;

            if (!isBomb) candyCount.current++;

            const item = {
                id: Math.random(),
                x: Math.random() * 90,
                y: 0,
                type: isBomb ? "bomb" : "candy"
            };

            setItems(prev => ({
                ...prev,
                [side]: [...prev[side], item]
            }));

            const delay = candyCount.current < 2 ? 3000 : 500 + Math.random() * 1500;
            setTimeout(spawn, delay);
        };

        spawn();
    }, [status]);


    //Movement and basket collision (WARNING: if both users spam keys at the same time, the movement may halt)
    const lastFrameRef = useRef(null);
    const tempRef = useRef(null);

    useEffect(() => {
        if (status !== "playing") return;

        const step = (time) => {
            if (!lastFrameRef.current) {
                lastFrameRef.current = time;
                tempRef.current = requestAnimationFrame(step);
                return;
            }

            const delta = time - lastFrameRef.current;
            lastFrameRef.current = time;

            setItems(prev => {
                const updateSide = (side, player, setPlayer) =>
                    prev[side].flatMap(item => {
                        const newY = item.y + 0.5 * delta / 16;
                        if (newY >= 85) {
                            const leftEdge = player.basketX - 8;
                            const rightEdge = player.basketX + 8;

                            if (item.x >= leftEdge && item.x <= rightEdge) {
                                setPlayer(p => ({
                                    ...p,
                                    score: Math.max(
                                        0,
                                        p.score + (item.type === "bomb" ? -1 : 1)
                                    )
                                }));
                            }
                            return [];
                        }

                        if (newY > 95) return [];

                        return [{ ...item, y: newY }];
                    });

                return {
                    left: updateSide("left", left, setLeft),
                    right: updateSide("right", right, setRight)
                };
            });

            tempRef.current = requestAnimationFrame(step);
        };

        tempRef.current = requestAnimationFrame(step);

        return () => {
            cancelAnimationFrame(tempRef.current);
            lastFrameRef.current = null;
        };
    }, [status, left, right]);

    useEffect(() => {
        const handleKey = e => {
            if (status !== "playing") return;

            if (e.key === "a") {
                setLeft(p => ({ ...p, basketX: Math.max(5, p.basketX - 4) }));
            }
            if (e.key === "d") {
                setLeft(p => ({ ...p, basketX: Math.min(95, p.basketX + 4) }));
            }

            if (e.key === "ArrowLeft") {
                setRight(p => ({ ...p, basketX: Math.max(5, p.basketX - 4) }));
            }
            if (e.key === "ArrowRight") {
                setRight(p => ({ ...p, basketX: Math.min(95, p.basketX + 4) }));
            }
        };

        window.addEventListener("keydown", handleKey);
        return () => window.removeEventListener("keydown", handleKey);
    }, [status]);

    useEffect(() => {
        if (timeLeft === 0) {
            setStatus("finished");
            setItems({ left: [], right: [] });
        }
    }, [timeLeft]);

    return {
        status,
        timeLeft,
        left,
        right,
        items,
        startGame
    };
}