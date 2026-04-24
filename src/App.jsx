import React from 'react';
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext"; 
import RoleGuard from "./guards/RoleGuard";
import { Toaster } from 'react-hot-toast'; 
import { motion, AnimatePresence } from 'framer-motion'; // Para transiciones de página

// Componentes Globales
import Navbar from "./components/Navbar/Navbar";
import Home from "./pages/Home"; 

// Páginas
import Login from "./pages/Login";
import ClientDashboard from "./pages/cliente/ClientDashboard";
import BarberPanel from "./pages/barbero/BarberPanel";
import AdminManagementPanel from "./pages/admin/AdminManagementPanel"; 
import Store from "./pages/ecommerce/Store"; 
import CartView from "./pages/ecommerce/CartView"; 

function App() {
  return (
    <AuthProvider>
      <CartProvider> 
        <BrowserRouter>
          {/* Configuración de Notificaciones Premium */}
          <Toaster 
            position="top-right"
            reverseOrder={false}
            toastOptions={{
              duration: 4000,
              style: {
                background: '#0a0a0a',
                color: '#fff',
                border: '1px solid #1a1a1a',
                fontSize: '11px',
                fontWeight: '900',
                textTransform: 'uppercase',
                letterSpacing: '2px',
                borderRadius: '12px',
                padding: '16px',
              },
              success: {
                iconTheme: { primary: '#d4af37', secondary: '#000' },
              },
            }}
          />

          <Navbar /> 
          
          <main className="bg-black min-h-screen w-full font-poppins">
            {/* AnimatePresence permite animar la salida de componentes al cambiar de ruta */}
            <AnimatePresence mode="wait">
              <Routes>
                {/* ---  RUTAS PÚBLICAS (Accesibles sin Login) --- */}
                <Route path="/" element={<Home />} />
                <Route path="/login" element={<Login />} />
                
                {/* Dejamos la tienda visible para todos, el RoleGuard dentro de Store 
                    podría manejar si pueden o no añadir al carrito */}
                <Route path="/tienda" element={<Store />} />

                {/* ---  RUTAS PROTEGIDAS (Requieren Login y Rol) --- */}
                
                {/* Módulo 1: Cliente */}
                <Route element={<RoleGuard allowedRoles={['cliente']} />}>
                  <Route path="/cliente" element={<ClientDashboard />} />
                  <Route path="/carrito" element={<CartView />} />
                </Route>

                {/* Módulo 2: Barbero Operativo */}
                <Route element={<RoleGuard allowedRoles={['barbero', 'admin']} />}>
                  <Route path="/barbero" element={<BarberPanel />} />
                </Route>

                {/* Módulo 3: Administración Central */}
                <Route element={<RoleGuard allowedRoles={['admin']} />}>
                  <Route path="/admin" element={<AdminManagementPanel />} />
                </Route>

                {/* ---  MANEJO DE ERROR 404 --- */}
                <Route path="*" element={
                  <motion.div 
                    initial={{ opacity: 0 }} 
                    animate={{ opacity: 1 }} 
                    className="flex flex-col items-center justify-center text-center p-24 bg-black text-white gap-6 min-h-screen"
                  >
                    <span className="text-[#d4af37] text-[10px] font-black uppercase tracking-[10px] mb-2">Error_System</span>
                    <h2 className="text-9xl font-black italic text-[#d4af37] drop-shadow-[0_0_30px_rgba(212,175,55,0.2)]">404</h2>
                    <p className="text-zinc-500 uppercase tracking-[4px] text-[10px] font-bold max-w-xs leading-relaxed">
                      El acceso solicitado ha sido movido o no existe en la red Real360.
                    </p>
                    <button 
                      onClick={() => window.location.href = "/"} 
                      className="mt-6 bg-white text-black px-14 py-4 font-black rounded-full uppercase text-[10px] tracking-[2px] hover:bg-[#d4af37] transition-all duration-500 shadow-xl"
                    >
                      Restablecer Inicio
                    </button>
                  </motion.div>
                } />
              </Routes>
            </AnimatePresence>
          </main>
        </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;