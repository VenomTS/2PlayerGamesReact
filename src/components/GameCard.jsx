export default function GameCard({ title }) {
    return (
        <div className="w-48 h-56 bg-purple-300 rounded-2xl
                    flex flex-col items-center justify-center
                    shadow-lg hover:scale-105 transition">

            <div className="w-32 h-20 bg-black rounded mb-4" />
            <span className="font-semibold text-center px-2">{title}</span>
        </div>
    );
}