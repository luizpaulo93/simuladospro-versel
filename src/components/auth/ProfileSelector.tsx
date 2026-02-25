import React from 'react';
import { ProfileType, ProfileOption } from '../../types';
import { GraduationCap, Building2, Users, ShieldCheck } from 'lucide-react';

interface ProfileSelectorProps {
  activeProfile: ProfileType;
  onChange: (profile: ProfileType) => void;
}

const ProfileSelector: React.FC<ProfileSelectorProps> = ({ activeProfile, onChange }) => {
  const profiles: ProfileOption[] = [
    { id: 'aluno', label: 'Aluno', icon: <GraduationCap className="w-5 h-5" /> },
    { id: 'curso', label: 'Curso', icon: <Building2 className="w-5 h-5" /> },
    { id: 'colab', label: 'Colab', icon: <Users className="w-5 h-5" /> },
    { id: 'admin', label: 'Admin', icon: <ShieldCheck className="w-5 h-5" /> },
  ];

  return (
    <div className="bg-gray-50 p-1.5 rounded-2xl flex items-center justify-between border border-gray-100">
      {profiles.map((profile) => {
        const isActive = activeProfile === profile.id;
        return (
          <button
            key={profile.id}
            onClick={() => onChange(profile.id)}
            className={`
              flex flex-col items-center justify-center py-3 px-2 rounded-xl flex-1 transition-all duration-300
              ${isActive
                ? 'bg-primary text-white shadow-md transform scale-105'
                : 'text-gray-400 hover:bg-gray-100 hover:text-gray-600'
              }
            `}
            type="button"
          >
            <div className={`mb-1.5 ${isActive ? 'text-white' : 'text-current'}`}>
              {profile.icon}
            </div>
            <span className="text-xs font-medium tracking-wide">{profile.label}</span>
          </button>
        );
      })}
    </div>
  );
};

export default ProfileSelector;