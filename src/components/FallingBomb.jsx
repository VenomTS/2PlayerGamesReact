export default function BombItem({ x, y }) {
    return (
        <div
            className="absolute text-2xl"
            style={{ left: `${x}%`, top: `${y}%` }}>
            💣
        </div>
    );
}