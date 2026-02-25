import React from 'react';
import { Mail, Phone, MapPin } from 'lucide-react';

const Footer = () => {
    return (
        <footer className="bg-black/80 border-t border-white/5 pt-16 pb-8 relative z-10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-12 mb-12">

                    <div className="col-span-1 md:col-span-1">
                        <span className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-purple-400 mb-4 block">
                            SimuladosPro
                        </span>
                        <p className="text-gray-400 text-sm leading-relaxed mb-6">
                            A solução definitiva para instituições de ensino que buscam excelência metrológica e avaliações precisas com base na Teoria da Resposta ao Item.
                        </p>
                    </div>

                    <div>
                        <h4 className="text-white font-semibold mb-4">Contato</h4>
                        <ul className="space-y-3">
                            <li className="flex items-center text-gray-400 text-sm gap-3">
                                <a href="https://wa.me/5591980461223" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 hover:text-indigo-400 transition-colors">
                                    <Phone className="w-4 h-4 text-indigo-400" />
                                    <span>(91) 98046-1223</span>
                                </a>
                            </li>
                            <li className="flex items-center text-gray-400 text-sm gap-3">
                                <MapPin className="w-4 h-4 text-indigo-400" />
                                <span>Brasil</span>
                            </li>
                        </ul>
                    </div>

                    <div>
                        <h4 className="text-white font-semibold mb-4">Legal</h4>
                        <ul className="space-y-3">
                            <li>
                                <a href="#" className="text-gray-400 text-sm hover:text-indigo-400 transition-colors">Termos de Uso</a>
                            </li>
                            <li>
                                <a href="#" className="text-gray-400 text-sm hover:text-indigo-400 transition-colors">Política de Privacidade</a>
                            </li>
                            <li>
                                <a href="#" className="text-gray-400 text-sm hover:text-indigo-400 transition-colors">LGPD</a>
                            </li>
                        </ul>
                    </div>

                </div>

                <div className="border-t border-white/10 pt-8 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-gray-500">
                    <p>© {new Date().getFullYear()} SimuladosPro. Todos os direitos reservados.</p>
                    <p>Feito para educadores do futuro.</p>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
