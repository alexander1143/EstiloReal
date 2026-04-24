import React, { useState, useEffect, useMemo, memo } from 'react';
import { db } from '../../config/firebase';
import { 
  collection, addDoc, query, where, getDocs, 
  deleteDoc, doc, serverTimestamp, onSnapshot 
} from 'firebase/firestore';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-hot-toast';
import emailjs from '@emailjs/browser'; 

const ClientDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [activeTab, setActiveTab] = useState('agenda'); 
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [showWelcome, setShowWelcome] = useState(true);

  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [service, setService] = useState('Corte Clásico');
  const [barber, setBarber] = useState('Cualquier Barbero');
  const [myAppointments, setMyAppointments] = useState([]);
  const [myOrders, setMyOrders] = useState([]);
  const [dbBarbers, setDbBarbers] = useState([]);
  const [points, setPoints] = useState(0);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Buenos días";
    if (hour < 18) return "Buenas tardes";
    return "Buenas noches";
  };

  useEffect(() => {
    if (!user) return;

    const timer = setTimeout(() => setShowWelcome(false), 3000);
    
    // Escucha de barberos en tiempo real
    const unsubBarbers = onSnapshot(collection(db, "barbers"), (snap) => {
      setDbBarbers(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });

    // --- CORRECCIÓN DE SINCRONIZACIÓN ---
    // Escucha de compras: Usamos 'userId' para que coincida con la Transaction del CartView
    const qOrders = query(
      collection(db, "orders"), 
      where("userId", "==", user.uid)
    );

    const unsubOrders = onSnapshot(qOrders, (snap) => {
      const ordersData = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      
      const sortedOrders = ordersData.sort((a, b) => {
        return (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0);
      });

      setMyOrders(sortedOrders);

      // Recalcular puntos: 1 punto por cada $10.000 invertidos
      const totalSpent = sortedOrders.reduce((acc, curr) => acc + (Number(curr.total) || 0), 0);
      setPoints(Math.floor(totalSpent / 10000));
    });

    // Escucha de citas: Buscamos por 'clientId' como lo guarda el handleBooking
    const qApps = query(
      collection(db, "appointments"), 
      where("clientId", "==", user.uid)
    );
    
    const unsubApps = onSnapshot(qApps, (snap) => {
      const apps = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setMyAppointments(apps.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)));
      setFetching(false);
    });

    return () => { 
      unsubBarbers(); 
      unsubOrders(); 
      unsubApps();
      clearTimeout(timer); 
    };
  }, [user]);

  const sendEmailNotification = async (appointmentData) => {
    const templateParams = {
      to_name: user.email.split('@')[0],
      to_email: user.email,
      service_name: appointmentData.service,
      date: appointmentData.date,
      time: appointmentData.time,
      barber_name: appointmentData.barberName,
      reply_to: "estiloreal360@gmail.com"
    };

    try {
      // await emailjs.send('YOUR_SERVICE_ID', 'YOUR_TEMPLATE_ID', templateParams, 'YOUR_PUBLIC_KEY');
    } catch (error) {
      console.error("Error al enviar email:", error);
    }
  };

  const handleBooking = async (e) => {
    e.preventDefault();
    if (!date || !time) return toast.error("Selecciona fecha y hora.");
    
    const selectedBarberObj = dbBarbers.find(b => b.name === barber);
    const appointmentData = {
      clientId: user.uid,
      clientName: user.email.split('@')[0],
      clientEmail: user.email,
      date, time, service,
      barberName: barber,
      barberId: selectedBarberObj?.id || 'any',
      barberEmail: selectedBarberObj?.email || 'any', 
      status: "pendiente",
      createdAt: serverTimestamp()
    };

    setLoading(true);
    try {
      await addDoc(collection(db, "appointments"), appointmentData);
      await sendEmailNotification(appointmentData);
      toast.success("✨ ¡Cita agendada correctamente!");
      setDate(''); setTime('');
    } catch (e) { 
      toast.error("Error al agendar cita."); 
    } finally { setLoading(false); }
  };

  const cancelAppointment = async (id) => {
    if (window.confirm("¿Estás seguro de cancelar este turno?")) {
      try {
        await deleteDoc(doc(db, "appointments", id));
        toast.success("Turno cancelado");
      } catch (e) {
        toast.error("No se pudo cancelar.");
      }
    }
  };

  return (
    <div className="flex min-h-screen bg-[#050505] text-white font-poppins relative">
      {/* BIENVENIDA ANIMADA - MANTENIDA */}
      <AnimatePresence>
        {showWelcome && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, y: -20 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black backdrop-blur-md"
          >
            <div className="text-center">
              <h2 className="text-5xl md:text-7xl font-black italic uppercase tracking-tighter leading-none">
                {getGreeting()}, <br/>
                <span className="text-[#d4af37]">{user?.email.split('@')[0]}</span>
              </h2>
              <p className="text-zinc-500 text-[10px] uppercase tracking-[8px] mt-4 font-bold">EstiloReal Elite Access</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ⚡ SIDEBAR - MANTENIDA */}
      <aside className="w-72 border-r border-zinc-900 p-8 flex flex-col hidden md:flex">
        <h2 className="text-2xl font-black tracking-widest text-center uppercase mb-12">Estilo<span className="text-[#d4af37]">Real</span></h2>
        
        <div className="bg-gradient-to-br from-[#d4af37] to-[#b8962d] p-5 rounded-3xl mb-10 text-black shadow-lg shadow-[#d4af37]/20">
          <p className="text-[8px] font-black uppercase tracking-widest opacity-80">Puntos de Lealtad</p>
          <div className="flex justify-between items-end mt-2">
            <h4 className="text-3xl font-black">{points}</h4>
            <span className="text-[10px] font-bold uppercase italic text-black/60">Real Points</span>
          </div>
        </div>

        <nav className="flex flex-col gap-2">
          {['agenda', 'compras'].map((tab) => (
            <button 
              key={tab} 
              onClick={() => setActiveTab(tab)} 
              className={`flex items-center justify-between p-4 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all ${activeTab === tab ? 'bg-zinc-900 text-[#d4af37]' : 'text-zinc-600 hover:text-white'}`}
            >
              <div className="flex items-center gap-3">
                <i className={`bi ${tab === 'agenda' ? 'bi-calendar3' : 'bi-bag-check'}`}></i>
                {tab === 'agenda' ? 'Mi Agenda' : 'Mis Compras'}
              </div>
            </button>
          ))}
          <hr className="border-zinc-900 my-6" />
          <button onClick={() => navigate('/tienda')} className="flex items-center gap-3 p-4 text-zinc-600 hover:text-[#d4af37] text-[10px] font-black uppercase tracking-[3px]">
            <i className="bi bi-shop"></i> Store Online
          </button>
        </nav>
      </aside>

      <main className="flex-1 p-6 md:p-12 overflow-y-auto">
        <header className="mb-12">
          <h1 className="text-4xl md:text-6xl font-black italic uppercase tracking-tighter leading-none">
            Panel <span className="text-[#d4af37]">Vip</span>
          </h1>
          <p className="text-zinc-500 text-[10px] font-bold mt-3 uppercase italic tracking-[5px]">Tu espacio exclusivo de estilo</p>
        </header>

        {/* TAB AGENDA */}
        {activeTab === 'agenda' && (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-10">
            <section className="bg-zinc-950/50 border border-zinc-900 p-10 rounded-[40px] shadow-2xl backdrop-blur-sm">
              <h3 className="text-zinc-500 text-[10px] font-black tracking-[4px] mb-10 uppercase italic border-b border-zinc-900/50 pb-4">Nuevo Turno</h3>
              <form onSubmit={handleBooking} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[9px] text-zinc-600 font-black uppercase tracking-widest ml-2">Selecciona tu Artista</label>
                  <select value={barber} onChange={(e) => setBarber(e.target.value)} className="w-full bg-black border border-zinc-900 p-5 rounded-2xl text-xs outline-none focus:border-[#d4af37] transition-all">
                    <option value="Cualquier Barbero">Cualquier Barbero</option>
                    {dbBarbers.map(b => <option key={b.id} value={b.name}>{b.name}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="bg-black border border-zinc-900 p-5 rounded-2xl text-xs text-white" style={{colorScheme:'dark'}} required />
                  <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="bg-black border border-zinc-900 p-5 rounded-2xl text-xs text-white" style={{colorScheme:'dark'}} required />
                </div>
                <button type="submit" disabled={loading} className="w-full py-5 bg-[#d4af37] text-black font-black rounded-2xl hover:bg-white transition-all uppercase tracking-widest text-[10px]">
                  {loading ? "Sincronizando..." : "Confirmar Cita Real"}
                </button>
              </form>
            </section>

            <section>
              <h3 className="text-zinc-500 text-[10px] font-black tracking-[4px] mb-10 uppercase italic border-b border-zinc-900/50 pb-4">Próximos Servicios</h3>
              <div className="space-y-4 max-h-[500px] overflow-y-auto pr-4 custom-scrollbar">
                {myAppointments.length > 0 ? myAppointments.map(app => (
                  <div key={app.id} className="bg-zinc-950 border border-zinc-900 p-6 rounded-3xl flex justify-between items-center group hover:border-[#d4af37]/30 transition-all">
                    <div>
                      <p className="font-black text-white text-sm uppercase tracking-tight">{app.service}</p>
                      <p className="text-[10px] text-[#d4af37] font-bold mt-1 uppercase">{app.date} • {app.time} HS</p>
                      <p className="text-[8px] text-zinc-600 mt-2 font-black uppercase tracking-widest italic">Barbero: {app.barberName}</p>
                    </div>
                    <button onClick={() => cancelAppointment(app.id)} className="w-10 h-10 flex items-center justify-center rounded-xl bg-zinc-900 text-zinc-700 hover:bg-red-600 hover:text-white transition-all">
                      <i className="bi bi-x-lg"></i>
                    </button>
                  </div>
                )) : (
                  <div className="p-10 border border-zinc-900 border-dashed rounded-3xl text-center">
                    <p className="text-zinc-700 text-[10px] uppercase font-black">No hay citas programadas</p>
                  </div>
                )}
              </div>
            </section>
          </div>
        )}

        {/* TAB COMPRAS */}
        {activeTab === 'compras' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-4xl space-y-6">
            <h3 className="text-zinc-500 text-[10px] font-black tracking-[4px] mb-10 uppercase italic border-b border-zinc-900/50 pb-4">Historial de Productos</h3>
            {myOrders.length > 0 ? myOrders.map(order => (
              <div key={order.id} className="bg-zinc-950 border border-zinc-900 p-8 rounded-[35px] hover:border-zinc-700 transition-all shadow-xl">
                <div className="flex flex-col md:flex-row justify-between items-start gap-6">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-6">
                      <span className={`text-[8px] font-black px-4 py-1.5 rounded-full uppercase ${order.status === 'pendiente' ? 'bg-[#d4af37] text-black' : 'bg-green-500 text-black'}`}>
                        {order.status}
                      </span>
                      <span className="text-zinc-800 text-[9px] font-black tracking-widest">#{order.id.slice(-8).toUpperCase()}</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {order.items?.map((item, idx) => (
                        <div key={idx} className="bg-black p-4 rounded-2xl border border-zinc-900 flex justify-between items-center">
                          <span className="text-[10px] text-zinc-400 font-bold uppercase">{item.name}</span>
                          <span className="text-[10px] text-[#d4af37] font-black">x{item.quantity}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="md:border-l border-zinc-900 md:pl-10 flex flex-col justify-center min-w-[180px]">
                    <p className="text-zinc-700 text-[9px] font-black uppercase mb-1">Inversión Total</p>
                    <p className="text-3xl font-black text-white">${Number(order.total || 0).toLocaleString()}</p>
                    {order.createdAt && (
                      <p className="text-[8px] text-zinc-500 mt-2 uppercase font-bold italic">
                        {new Date(order.createdAt.seconds * 1000).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )) : (
              <div className="text-center py-20 bg-zinc-950/30 rounded-[40px] border border-dashed border-zinc-900">
                <p className="text-zinc-600 text-[10px] font-black uppercase tracking-[5px]">Aún no has realizado compras</p>
                <button onClick={() => navigate('/tienda')} className="mt-6 text-[#d4af37] text-[9px] font-black uppercase underline tracking-widest">Visitar la tienda</button>
              </div>
            )}
          </motion.div>
        )}
      </main>
    </div>
  );
};

export default memo(ClientDashboard);