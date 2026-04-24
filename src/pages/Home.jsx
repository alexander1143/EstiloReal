import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext'; // Integración con seguridad

const Home = () => {
  const navigate = useNavigate();
  const { user } = useAuth(); // Para manejar la lógica de "antes de iniciar sesión"

  // Función para manejar la navegación con lógica de acceso
  const handleProtectedAction = (path) => {
    if (!user) {
      navigate('/login');
    } else {
      navigate(path);
    }
  };

  return (
    <div className="relative min-h-screen bg-black overflow-hidden font-poppins">
      
      {/* 🎬 BACKGROUND: Video con corrección de color cinemática */}
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 bg-gradient-to-b from-black/90 via-black/20 to-black z-10" />
        <video 
          autoPlay muted loop playsInline
          className="w-full h-full object-cover grayscale opacity-40 brightness-75 scale-105"
        >
          <source src="https://assets.mixkit.co/videos/preview/mixkit-barber-cutting-hair-with-a-clipper-4022-large.mp4" type="video/mp4" />
        </video>
      </div>

      {/* HERO CONTENT */}
      <div className="relative z-20 flex flex-col items-center justify-center min-h-screen px-6 text-center">
        
        <motion.div
          initial={{ opacity: 0, letterSpacing: "0px" }}
          animate={{ opacity: 1, letterSpacing: "8px" }}
          transition={{ duration: 1.2 }}
          className="text-[#d4af37] text-[10px] md:text-xs font-black uppercase mb-6"
        >
          EstiloReal360 • Cali, Colombia
        </motion.div>

        <motion.h1 
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: "easeOut" }}
          className="text-7xl md:text-9xl font-black italic uppercase tracking-tighter leading-none mb-12 select-none"
        >
          TU IMAGEN<br/>
          <span className="text-[#d4af37] drop-shadow-[0_0_35px_rgba(212,175,55,0.5)]">ES REAL</span>
        </motion.h1>

        {/* PANEL DE ACCIÓN DINÁMICO */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.8, duration: 0.5 }}
          className="flex flex-wrap justify-center gap-4 md:gap-8 mt-4"
        >
          <button 
            onClick={() => handleProtectedAction('/cliente')}
            className="group relative px-12 py-5 bg-[#d4af37] text-black font-black uppercase text-[10px] tracking-[3px] rounded-2xl overflow-hidden transition-all hover:scale-105 active:scale-95 shadow-2xl shadow-[#d4af37]/20"
          >
            <div className="absolute inset-0 bg-white/40 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 skew-x-12" />
            <i className="bi bi-calendar-check-fill mr-2"></i> Agendar Cita
          </button>

          <button 
            onClick={() => navigate('/tienda')}
            className="px-12 py-5 bg-zinc-950/80 text-white border border-zinc-800 font-black uppercase text-[10px] tracking-[3px] rounded-2xl hover:bg-white hover:text-black transition-all backdrop-blur-md"
          >
            <i className="bi bi-bag-heart-fill mr-2"></i> Shop Online
          </button>
        </motion.div>

        {/* STAFF ACCESS - Minimalista */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.5 }}
          className="absolute bottom-32 flex gap-8 items-center"
        >
          <button onClick={() => handleProtectedAction('/barbero')} className="text-zinc-600 hover:text-white text-[9px] font-black uppercase tracking-widest transition-colors flex items-center gap-2">
            <i className="bi bi-person-badge"></i> Barber Staff
          </button>
          <div className="w-[1px] h-3 bg-zinc-800"></div>
          <button onClick={() => handleProtectedAction('/admin')} className="text-zinc-600 hover:text-[#d4af37] text-[9px] font-black uppercase tracking-widest transition-colors flex items-center gap-2">
            <i className="bi bi-shield-lock"></i> Central Admin
          </button>
        </motion.div>

        {/* INDICADOR DE SCROLL */}
        <motion.div 
          animate={{ y: [0, 15, 0] }}
          transition={{ repeat: Infinity, duration: 2.5 }}
          className="absolute bottom-10"
        >
          <div className="w-[1px] h-10 bg-gradient-to-b from-[#d4af37] to-transparent"></div>
        </motion.div>
      </div>

      {/* 🧩 FEATURES SECTION - Glassmorphism */}
      <section className="relative z-20 max-w-7xl mx-auto px-6 py-24 grid grid-cols-1 md:grid-cols-3 gap-8">
        {[
          { icon: 'bi-stars', title: 'Fidelización', desc: 'Acumula puntos por cada visita. Tu estilo tiene recompensa.' },
          { icon: 'bi-graph-up-arrow', title: 'Logística Pro', desc: 'Control total de agenda y stock en tiempo real.' },
          { icon: 'bi-phone-vibrate', title: 'App 360', desc: 'Gestiona tu imagen e historial desde cualquier lugar.' }
        ].map((item, idx) => (
          <motion.div 
            key={idx}
            whileHover={{ y: -10 }}
            className="p-10 bg-zinc-950/40 border border-zinc-900 rounded-[40px] backdrop-blur-xl hover:border-[#d4af37]/30 transition-all group"
          >
            <i className={`bi ${item.icon} text-[#d4af37] text-4xl block mb-6 group-hover:scale-110 transition-transform`}></i>
            <h3 className="text-xl font-black uppercase italic mb-3 tracking-tight">{item.title}</h3>
            <p className="text-zinc-500 text-xs leading-relaxed font-medium uppercase tracking-wide">{item.desc}</p>
          </motion.div>
        ))}
      </section>

      {/* FOOTER */}
      <footer className="relative z-20 py-12 text-center border-t border-zinc-900/50">
        <p className="text-zinc-800 text-[9px] font-black uppercase tracking-[12px] opacity-50">
          Luxury Experience • Cali • 2026
        </p>
      </footer>
    </div>
  );
};

export default Home;