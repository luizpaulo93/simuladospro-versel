import React from 'react';
import { GraduationCap, CheckCircle2 } from 'lucide-react';

const BrandingSection: React.FC = () => {
  return (
    <div className="h-full w-full bg-gradient-to-br from-[#6366f1] to-[#7c3aed] p-8 md:p-12 text-white flex flex-col justify-between relative overflow-hidden">
      
      {/* Decorative Circles */}
      <div className="absolute top-[-10%] left-[-10%] w-64 h-64 bg-white/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-80 h-80 bg-purple-500/20 rounded-full blur-3xl pointer-events-none"></div>

      {/* Header */}
      <div className="z-10">
        <div className="flex items-center gap-3 bg-white/20 backdrop-blur-sm w-fit px-4 py-2 rounded-xl mb-8 border border-white/10 shadow-lg">
          <GraduationCap className="w-6 h-6 text-white" />
          <span className="font-bold text-lg tracking-wide">SimuladosPro</span>
        </div>

        <h1 className="text-4xl md:text-5xl font-bold leading-tight mb-6 drop-shadow-sm">
          Sua jornada para a aprovação começa aqui.
        </h1>
        
        <p className="text-purple-100 text-lg md:text-xl font-light leading-relaxed max-w-md">
          Plataforma inteligente para gestão de simulados, análise de desempenho TRI e correção automatizada.
        </p>
      </div>

      {/* Floating Card */}
      <div className="mt-12 z-10">
        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/20 shadow-xl flex items-center gap-4">
          <div className="flex -space-x-3">
             <img 
               src="https://picsum.photos/id/64/100/100" 
               alt="Student 1" 
               className="w-10 h-10 rounded-full border-2 border-purple-500 object-cover"
             />
             <img 
               src="https://picsum.photos/id/91/100/100" 
               alt="Student 2" 
               className="w-10 h-10 rounded-full border-2 border-purple-500 object-cover"
             />
             <img 
               src="https://picsum.photos/id/177/100/100" 
               alt="Student 3" 
               className="w-10 h-10 rounded-full border-2 border-purple-500 object-cover"
             />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-0.5">
               <div className="w-2.5 h-2.5 bg-yellow-400 rounded-full animate-pulse"></div>
               <span className="font-semibold text-sm">Correção em tempo real</span>
            </div>
            <p className="text-xs text-purple-200">Junte-se a milhares de estudantes.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BrandingSection;