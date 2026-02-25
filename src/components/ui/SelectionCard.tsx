import React from 'react';
import { Check } from 'lucide-react';

interface SelectionCardProps {
  selected: boolean;
  onClick: () => void;
  title: string;
  subtitle?: string;
  // Props para o estilo "Badge/Avatar" (ex: CI, CH da imagem)
  badgeText?: string;
  badgeColorClass?: string; // ex: "bg-green-100 text-green-700"
  // Props para ícones
  icon?: React.ReactNode;
}

export const SelectionCard: React.FC<SelectionCardProps> = ({
  selected,
  onClick,
  title,
  subtitle,
  badgeText,
  badgeColorClass = "bg-gray-100 text-gray-700",
  icon
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`
        relative flex flex-col items-center justify-center p-4 rounded-2xl border-2 transition-all duration-200 w-full h-full min-h-[100px]
        ${selected
          ? 'border-primary bg-primary/5 shadow-sm ring-1 ring-primary'
          : 'border-gray-100 bg-white hover:border-gray-200 hover:bg-gray-50'
        }
      `}
    >
      {selected && (
        <div className="absolute top-2 right-2 text-primary bg-white rounded-full p-0.5 shadow-sm">
          <Check className="w-4 h-4" />
        </div>
      )}

      {/* Badge Style (Como na imagem do Simulado) */}
      {badgeText && (
        <div className={`w-12 h-12 rounded-full flex items-center justify-center text-sm font-bold mb-3 ${badgeColorClass} ${selected ? '' : 'bg-opacity-50'}`}>
          {badgeText}
        </div>
      )}

      {/* Icon Style (Genérico) */}
      {icon && !badgeText && (
        <div className={`mb-3 ${selected ? 'text-primary' : 'text-gray-400'}`}>
          {icon}
        </div>
      )}

      <div className="text-center">
        <h4 className={`text-sm font-bold leading-tight ${selected ? 'text-primary' : 'text-gray-700'}`}>
          {title}
        </h4>
        {subtitle && (
          <p className="text-xs text-gray-500 mt-1">
            {subtitle}
          </p>
        )}
      </div>
    </button>
  );
};