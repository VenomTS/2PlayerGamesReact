export default function Basket({ x }) {
    return (
        <div
            className="absolute bottom-4 w-20 h-10 bg-yellow-700 rounded-b-xl border-4 border-yellow-900"
            style={{ left: `${x}%`, transform: "translateX(-50%)" }}
        >
            {/* Basket hole */}
            <div className="absolute top-1 left-2 right-2 h-3 bg-black/30 rounded-full" />
        </div>
    );
}