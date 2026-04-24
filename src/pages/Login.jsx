import React, { useState, memo } from 'react';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import { useNavigate } from "react-router-dom";
import { auth, db } from "../config/firebase";
import { motion } from "framer-motion"; // Para animaciones de entrada
import { toast } from "react-hot-toast"; // Para notificaciones pro

const Login = () => {
  const [isRegistering, setIsRegistering] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isRegistering) {
        // --- REGISTRO ---
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        await setDoc(doc(db, "users", user.uid), {
          uid: user.uid,
          email: user.email,
          rol: "cliente",
          createdAt: serverTimestamp()
        });

        toast.success("BIENVENIDO AL CLUB REAL");
        navigate("/cliente", { replace: true });
      } else {
        // --- LOGIN ---
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        const userDocSnap = await getDoc(doc(db, "users", user.uid));

        if (userDocSnap.exists()) {
          const userRole = userDocSnap.data().rol;
          toast.success(`SESIÓN INICIADA: ${userRole.toUpperCase()}`);
          
          // Redirección basada en rol
          const paths = { admin: "/admin", barbero: "/barbero", cliente: "/cliente" };
          navigate(paths[userRole] || "/cliente", { replace: true });
        } else {
          navigate("/cliente", { replace: true });
        }
      }
    } catch (error) {
      const messages = {
        'auth/email-already-in-use': "Este correo ya existe.",
        'auth/invalid-credential': "Acceso denegado: Credenciales incorrectas.",
        'auth/weak-password': "Seguridad baja: Usa más de 6 caracteres.",
        'auth/user-not-found': "No existe este perfil."
      };
      toast.error(messages[error.code] || "ERROR DE AUTENTICACIÓN");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex justify-center items-center bg-black overflow-hidden px-5">
      
      {/* 🎬 FONDO: Mantenemos la estética del Home para coherencia visual */}
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 bg-gradient-to-tr from-black via-zinc-950/80 to-black z-10" />
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-[#d4af37]/5 rounded-full blur-[120px]" />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-20 w-full max-w-md"
      >
        <div className="bg-zinc-900/40 backdrop-blur-xl p-8 md:p-12 rounded-[40px] border border-zinc-800/50 shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
          <form onSubmit={handleSubmit} className="flex flex-col gap-6">
            <header className="text-center mb-6">
              <h2 className="text-white text-4xl font-black italic tracking-tighter leading-none">
                ESTILO<span className="text-[#d4af37]">REAL</span>
              </h2>
              <p className="text-zinc-500 text-[9px] mt-4 uppercase tracking-[5px] font-black italic">
                {isRegistering ? 'Luxury Membership' : 'Authorized Access Only'}
              </p>
            </header>

            <div className="space-y-5">
              <div className="flex flex-col gap-2">
                <label className="text-[9px] text-zinc-500 font-black uppercase tracking-widest ml-1">Email</label>
                <input 
                  type="email" 
                  placeholder="ID@ESTILOREAL.COM" 
                  className="p-4 bg-black/50 border border-zinc-800 rounded-2xl focus:border-[#d4af37] text-white outline-none text-xs transition-all placeholder:text-zinc-800"
                  onChange={(e) => setEmail(e.target.value)} 
                  required
                />
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-[9px] text-zinc-500 font-black uppercase tracking-widest ml-1">Contraseña</label>
                <input 
                  type="password" 
                  placeholder="••••••••" 
                  className="p-4 bg-black/50 border border-zinc-800 rounded-2xl focus:border-[#d4af37] text-white outline-none text-xs transition-all placeholder:text-zinc-800"
                  onChange={(e) => setPassword(e.target.value)} 
                  required
                />
              </div>
            </div>
            
            <button 
              type="submit" 
              disabled={loading} 
              className="group relative p-5 bg-[#d4af37] text-black font-black rounded-2xl mt-4 text-[10px] tracking-[3px] uppercase overflow-hidden hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50"
            >
              <div className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-500 skew-x-12" />
              {loading ? "Sincronizando..." : isRegistering ? "Unirse Ahora" : "Entrar al Panel"}
            </button>

            <div className="flex flex-col gap-4 mt-4">
              <button 
                type="button"
                onClick={() => setIsRegistering(!isRegistering)} 
                className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest hover:text-white transition-colors"
              >
                {isRegistering ? "¿Ya tienes cuenta? Ingresa" : "¿Sin acceso? Regístrate aquí"}
              </button>
              
              <button 
                type="button"
                onClick={() => navigate('/')}
                className="text-zinc-700 text-[8px] font-black uppercase tracking-[4px] hover:text-[#d4af37] transition-all"
              >
                Volver al inicio
              </button>
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  );
};

export default memo(Login);