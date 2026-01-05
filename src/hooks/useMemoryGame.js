import { useState, useEffect } from "react";

const ICONS = ["🍎", "🍌", "🍇", "🍓", "🍍", "🥝"]; //card items, possible to change if needed/wanted

const shuffle = (arr) =>
    [...arr].sort(() => Math.random() - 0.5);

export function useMemoryGame()
{
    const [cards, setCards] = useState(() =>
        shuffle([...ICONS, ...ICONS]).map((icon, i) => ({
            id: i,
            icon,
            flipped: false,
            removed: false,
            status: "offline" // offline | good | bad
        }))
    );

    const [turn, setTurn] = useState("left");
    const [scores, setScores] = useState({ left: 0, right: 0 });
    const [selected, setSelected] = useState([]);
    const [locked, setLocked] = useState(false);
    const [winner, setWinner] = useState(null);

    const handleFlip = (id) => {
        if (locked) return;

        setCards(prev =>
            prev.map(c =>
                c.id === id ? { ...c, flipped: true } : c
            )
        );

        setSelected(prev => [...prev, id]);
    };

    useEffect(() => {
        if (selected.length !== 2) return;

        setLocked(true);
        const [a, b] = selected;
        const cardA = cards.find(c => c.id === a);
        const cardB = cards.find(c => c.id === b);

        if (cardA.icon === cardB.icon) {
            // MATCH
            setCards(prev =>
                prev.map(c =>
                    c.id === a || c.id === b
                        ? { ...c, status: "good" }
                        : c
                )
            );

            setTimeout(() => {
                setCards(prev =>
                    prev.map(c =>
                        c.id === a || c.id === b
                            ? { ...c, removed: true }
                            : c
                    )
                );

                setScores(s => ({ ...s, [turn]: s[turn] + 1 }));
                setSelected([]);
                setLocked(false);
            }, 1000);
        } else {
            // NO MATCH
            setCards(prev =>
                prev.map(c =>
                    c.id === a || c.id === b
                        ? { ...c, status: "bad" }
                        : c
                )
            );

            setTimeout(() => {
                setCards(prev =>
                    prev.map(c =>
                        c.id === a || c.id === b
                            ? { ...c, flipped: false, status: "offline" }
                            : c
                    )
                );
                setSelected([]);
                setTurn(t => (t === "left" ? "right" : "left"));
                setLocked(false);
            }, 1000);
        }
    }, [selected]);

    useEffect(() => {
        if (cards.every(c => c.removed)) {
            if (scores.left > scores.right) setWinner("left");
            else if (scores.right > scores.left) setWinner("right");
            else setWinner("draw");
        }
    }, [cards]);

    return {
        cards,
        turn,
        scores,
        winner,
        handleFlip
    };
}
