import React, { useEffect, useState } from 'react';
import HeroSection from './HeroSection';
import FeaturesSection from './FeaturesSection';
import ScreenshotsSection from './ScreenshotsSection';
import Footer from './Footer';
import { MessageCircle } from 'lucide-react';

interface LandingPageProps {
    onEnterApp: () => void;
}

const LandingPage: React.FC<LandingPageProps> = ({ onEnterApp }) => {
    const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            setMousePosition({
                x: e.clientX,
                y: e.clientY,
            });
        };

        window.addEventListener('mousemove', handleMouseMove);
        return () => window.removeEventListener('mousemove', handleMouseMove);
    }, []);

    return (
        <div className="min-h-screen bg-[#0A0A0A] text-white selection:bg-indigo-500/30 font-sans selection:text-white relative overflow-hidden">
            {/* Space-Time Deformation Effect Background */}
            <div className="fixed inset-0 z-0 pointer-events-none">
                {/* Subtle base grid */}
                <div
                    className="absolute inset-0 opacity-[0.03]"
                    style={{
                        backgroundImage: `linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)`,
                        backgroundSize: '40px 40px',
                    }}
                />

                {/* Distorted Grid (Bending effect) */}
                <div
                    className="absolute inset-0 opacity-[0.08] pointer-events-none"
                    style={{
                        backgroundImage: `linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)`,
                        backgroundSize: '40px 40px',
                        maskImage: `radial-gradient(350px circle at ${mousePosition.x}px ${mousePosition.y}px, black 0%, transparent 100%)`,
                        WebkitMaskImage: `radial-gradient(350px circle at ${mousePosition.x}px ${mousePosition.y}px, black 0%, transparent 100%)`,
                        transform: 'scale(1.05)',
                        transformOrigin: `${mousePosition.x}px ${mousePosition.y}px`,
                    }}
                />

                {/* Spotlight following the mouse - Decreased intensity */}
                <div
                    className="absolute inset-0 transition-opacity duration-300 pointer-events-none"
                    style={{
                        background: `radial-gradient(600px circle at ${mousePosition.x}px ${mousePosition.y}px, rgba(99, 102, 241, 0.06), transparent 40%)`
                    }}
                />

                {/* Space-time distortion lens */}
                <div
                    className="absolute top-0 left-0 w-full h-full"
                >
                    <div
                        className="absolute rounded-full pointer-events-none mix-blend-screen transition-transform duration-75 ease-out"
                        style={{
                            width: '500px',
                            height: '500px',
                            background: 'radial-gradient(circle, rgba(99, 102, 241, 0.15) 0%, rgba(139, 92, 246, 0.05) 40%, transparent 70%)',
                            transform: `translate(${mousePosition.x - 250}px, ${mousePosition.y - 250}px)`,
                            filter: 'blur(30px)',
                        }}
                    />
                    <div
                        className="absolute rounded-full pointer-events-none transition-transform duration-[400ms] ease-out"
                        style={{
                            width: '250px',
                            height: '250px',
                            backdropFilter: 'contrast(115%) brightness(115%) blur(3px)',
                            WebkitBackdropFilter: 'contrast(115%) brightness(115%) blur(3px)',
                            border: '1px solid rgba(255, 255, 255, 0.03)',
                            transform: `translate(${mousePosition.x - 125}px, ${mousePosition.y - 125}px)`,
                        }}
                    />
                </div>

                {/* Base ambient glowing orbs */}
                <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-indigo-600/10 blur-[120px]" />
                <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-purple-600/10 blur-[120px]" />
            </div>

            <div className="relative z-10 flex flex-col min-h-screen">
                <HeroSection onEnterApp={onEnterApp} />

                {/* CTA WhatsApp Neon 1 */}
                <div className="flex justify-center -my-6 relative z-20">
                    <a
                        href="https://wa.me/5591980461223"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group relative inline-flex items-center justify-center gap-3 px-8 py-4 text-base font-bold text-white bg-green-500/10 rounded-full hover:bg-green-500/20 transition-all duration-300 overflow-hidden hover:scale-105 active:scale-95 shadow-[0_0_30px_rgba(34,197,94,0.4)] hover:shadow-[0_0_50px_rgba(34,197,94,0.6)] border border-green-500/50 backdrop-blur-md"
                    >
                        <div className="absolute inset-0 bg-gradient-to-r from-green-500/20 to-emerald-500/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 ease-in-out" />
                        <MessageCircle className="w-5 h-5 relative z-10 text-green-400" />
                        <span className="relative z-10 text-green-300 uppercase tracking-wide">ADQUIRIR AGORA PELO WHATSAPP</span>
                    </a>
                </div>

                <FeaturesSection />

                {/* CTA WhatsApp Neon 2 */}
                <div className="flex justify-center -mt-8 mb-12 relative z-20">
                    <a
                        href="https://wa.me/5591980461223"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group relative inline-flex items-center justify-center gap-3 px-8 py-4 text-base font-bold text-white bg-green-500/10 rounded-full hover:bg-green-500/20 transition-all duration-300 overflow-hidden hover:scale-105 active:scale-95 shadow-[0_0_30px_rgba(34,197,94,0.4)] hover:shadow-[0_0_50px_rgba(34,197,94,0.6)] border border-green-500/50 backdrop-blur-md"
                    >
                        <div className="absolute inset-0 bg-gradient-to-r from-green-500/20 to-emerald-500/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 ease-in-out" />
                        <MessageCircle className="w-5 h-5 relative z-10 text-green-400" />
                        <span className="relative z-10 text-green-300 uppercase tracking-wide">ADQUIRIR AGORA PELO WHATSAPP</span>
                    </a>
                </div>

                <ScreenshotsSection />

                {/* CTA WhatsApp Neon 3 */}
                <div className="flex justify-center -mt-16 mb-24 relative z-20">
                    <a
                        href="https://wa.me/5591980461223"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group relative inline-flex items-center justify-center gap-3 px-10 py-5 text-lg font-bold text-white bg-green-600 rounded-full hover:bg-green-500 transition-all duration-300 overflow-hidden hover:scale-105 active:scale-95 shadow-[0_0_40px_rgba(34,197,94,0.5)] hover:shadow-[0_0_60px_rgba(34,197,94,0.7)] border border-green-400"
                    >
                        <div className="absolute inset-0 bg-gradient-to-r from-green-500 to-emerald-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300 ease-in-out" />
                        <MessageCircle className="w-6 h-6 relative z-10 text-white" />
                        <span className="relative z-10 text-white uppercase tracking-wide">ADQUIRIR AGORA PELO WHATSAPP</span>
                    </a>
                </div>

                <Footer />
            </div>
        </div>
    );
};

export default LandingPage;
