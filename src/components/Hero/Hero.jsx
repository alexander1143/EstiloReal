import React, { memo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import BarberoImg from '../assets/Personaje.png';

const Hero = () => {
  const { user, role } = useAuth();
  const navigate = useNavigate();

  const handleBookingClick = () => {
    if (user) {
      // Navegación dinámica basada en el rol del usuario
      navigate(`/${role}`);
    } else {
      navigate('/login');
    }
  };

  return (
    <section className="relative min-h-[85vh] bg-black text-white flex flex-wrap items-center justify-center gap-10 px-[5%] py-20 overflow-hidden">
      {/* Contenedor de Texto */}
      <div className="max-w-[600px] text-left z-10">
        <span className="inline-block text-[#d4af37] text-[0.7rem] tracking-[3px] font-bold border-l-2 border-[#d4af37] pl-[10px] mb-5 uppercase">
          Cortes de alta calidad
        </span>
        
        <h1 className="text-5xl md:text-7xl font-black mb-6 tracking-tighter leading-[1.1] uppercase">
          Estilo Real <span className="text-[#d4af37]">360</span>
        </h1>
        
        <p className="text-gray-400 text-lg mb-10 leading-relaxed max-w-md">
          Transformamos tu imagen con la experiencia completa en barbería profesional y atención personalizada.
        </p>

        <div className="flex flex-wrap gap-5 items-center">
          <button 
            onClick={handleBookingClick}
            className="px-9 py-4 bg-white text-black text-[0.85rem] font-black uppercase rounded-sm hover:bg-[#d4af37] hover:text-white transition-all duration-300 ease-in-out transform active:scale-95 shadow-lg"
          >
            {user ? 'Ir a mi agenda' : 'Agenda tu cita'}
          </button>
          
          <a 
            href="#servicios" 
            className="text-[0.85rem] font-bold text-white border-b border-[#d4af37] pb-1 hover:text-[#d4af37] transition-colors"
          >
            Ver Servicios
          </a>
        </div>
      </div>

      {/* Contenedor de Imagen */}
      <div className="relative flex justify-center items-center group">
        {/* Overlay para degradado inferior */}
        <div className="absolute bottom-0 w-full h-1/3 bg-gradient-to-t from-black to-transparent z-10"></div>
        
        <img 
          src={BarberoImg} 
          alt="Barbero EstiloReal360" 
          loading="eager" // Hero image debe cargar rápido
          className="max-w-[320px] md:max-w-[450px] w-full filter grayscale contrast-[1.1] transition-all duration-700 group-hover:grayscale-0 z-0"
        />
      </div>
    </section>
  );
};

// Memoizamos para evitar re-renders innecesarios si el padre cambia pero el auth state no
export default memo(Hero);