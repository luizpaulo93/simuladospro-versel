import React from 'react';
import { Gauge } from 'lucide-react';

interface CoerenceGaugeProps {
    value: number; // 0 to 100
}

export const CoerenceGauge: React.FC<CoerenceGaugeProps> = ({ value }) => {
    // Constraints
    const normalizedValue = Math.min(Math.max(value, 0), 100);

    // Dynamic coloring for text
    let status = "COERÊNCIA ALTA";
    let colorClass = "text-[#2ECC71]";

    if (normalizedValue <= 30) {
        status = "COERÊNCIA BAIXA";
        colorClass = "text-[#F05A4F]";
    } else if (normalizedValue <= 63) {
        status = "COERÊNCIA REGULAR";
        colorClass = "text-[#F1C40F]";
    }

    const radius = 70;
    const pathLength = Math.PI * radius;
    // We want 3 equal segments with a small gap
    const gap = 4;
    const segmentLength = (pathLength - gap * 2) / 3;

    // Red -> Left, Yellow -> Center, Green -> Right
    const segments = [
        { color: '#F05A4F' }, // Red (Low)
        { color: '#F1C40F' }, // Yellow (Medium)
        { color: '#2ECC71' }  // Green (High)
    ];

    // 0% -> -90 deg (Left), 100% -> +90 deg (Right)
    const rotation = (normalizedValue / 100) * 180 - 90;

    return (
        <div className="flex flex-col items-center w-full max-w-lg mx-auto py-8">
            <div className="flex items-center gap-2 mb-2">
                <Gauge className="w-6 h-6 text-indigo-700" />
                <h3 className="text-2xl font-bold text-[#1E293B] tracking-tight">Coerência Pedagógica</h3>
            </div>
            <p className="text-slate-500 text-base mb-10 text-center px-4 max-w-md">
                Indica a consistência dos seus acertos. Acertar questões difíceis errando as fáceis reduz este índice.
            </p>

            <div className="relative flex items-center justify-center w-full h-44 overflow-hidden">
                {/* SVG Gauge */}
                <svg width="280" height="150" viewBox="0 0 200 120" className="transform translate-y-6">
                    {segments.map((seg, i) => {
                        const offset = -(i * (segmentLength + gap));
                        return (
                            <path
                                key={i}
                                d="M 30 100 A 70 70 0 0 1 170 100"
                                fill="none"
                                stroke={seg.color}
                                strokeWidth="22"
                                strokeDasharray={`${segmentLength} 1000`}
                                strokeDashoffset={offset}
                            />
                        );
                    })}

                    {/* Needle Pointer */}
                    <g transform={`rotate(${rotation}, 100, 100)`} className="transition-transform duration-1000 ease-out">
                        {/* Pointer Body */}
                        <polygon points="96,100 104,100 100,25" fill="#1E293B" stroke="#1E293B" strokeWidth="1" strokeLinejoin="round" />
                        {/* Base Circle */}
                        <circle cx="100" cy="100" r="8" fill="#1E293B" />
                    </g>
                </svg>
            </div>

            <div className="text-center flex flex-col items-center -mt-2">
                <span className={`text-[3.5rem] leading-none font-bold ${colorClass}`}>
                    {normalizedValue.toFixed(1)}%
                </span>
                <div className={`mt-2 text-sm font-bold tracking-[0.05em] uppercase ${colorClass}`}>
                    {status}
                </div>
            </div>
        </div>
    );
};
