import React, { useState, useEffect } from 'react';
import { db } from '../../config/firebase';
import { 
  collection, query, onSnapshot, doc, 
  updateDoc, where 
} from 'firebase/firestore';
import { useAuth } from '../../context/AuthContext';

const BarberPanel = () => {
  const { user, role } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('todos'); 
  const [stats, setStats] = useState({ hoy: 0, completados: 0, ingresos: 0 });

  useEffect(() => {
    if (!user) return;

    const appointmentsRef = collection(db, "appointments");
    
    // INTEGRACIÓN: Consulta optimizada
    // Si es admin ve todo, si es barbero filtra por su email único
    let q = query(appointmentsRef);
    
    if (role === 'barbero') {
      q = query(appointmentsRef, where("barberEmail", "==", user.email));
    }

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      //ORDENAMIENTO LOCAL: Evitamos errores de índice compuesto de Firestore
      const sortedApps = docs.sort((a, b) => {
        const dateTimeA = `${a.date} ${a.time}`;
        const dateTimeB = `${b.date} ${b.time}`;
        return dateTimeA.localeCompare(dateTimeB);
      });

      setAppointments(sortedApps);
      
      // Métricas en tiempo real
      const hoyStr = new Date().toISOString().split('T')[0];
      const appsHoy = sortedApps.filter(a => a.date === hoyStr);
      const completas = sortedApps.filter(a => a.status === 'confirmada');
      const totalIngresos = completas.reduce((acc, curr) => acc + (Number(curr.totalToPay) || 0), 0);
      
      setStats({ hoy: appsHoy.length, completados: completas.length, ingresos: totalIngresos });
      setLoading(false);
    }, (error) => {
      console.error("Error en Snapshot:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user, role]);

  const updateStatus = async (id, newStatus) => {
    try {
      await updateDoc(doc(db, "appointments", id), { status: newStatus });
    } catch (error) {
      console.error(error);
      alert("Error al actualizar estado.");
    }
  };

  const filteredApps = filterStatus === 'todos' 
    ? appointments 
    : appointments.filter(a => a.status === filterStatus);

  return (
    <div className="min-h-screen bg-black text-white p-6 md:p-12 font-sans animate-fadeIn">
      
      {/* DASHBOARD DE RENDIMIENTO */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
        <div className="bg-zinc-950 border border-zinc-900 p-8 rounded-[32px] shadow-2xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-[#d4af37]/5 rounded-full -mr-10 -mt-10 transition-transform group-hover:scale-150"></div>
          <p className="text-zinc-500 text-[10px] uppercase font-black tracking-[3px]">Citas Hoy</p>
          <h3 className="text-4xl font-black text-[#d4af37] mt-2">{stats.hoy}</h3>
        </div>
        <div className="bg-zinc-950 border border-zinc-900 p-8 rounded-[32px] shadow-2xl">
          <p className="text-zinc-500 text-[10px] uppercase font-black tracking-[3px]">Finalizados</p>
          <h3 className="text-4xl font-black text-green-500 mt-2">{stats.completados}</h3>
        </div>
        <div className="bg-zinc-950 border border-zinc-900 p-8 rounded-[32px] shadow-2xl">
          <p className="text-zinc-500 text-[10px] uppercase font-black tracking-[3px]">Ventas Estimadas</p>
          <h3 className="text-4xl font-black text-white mt-2">${stats.ingresos.toLocaleString()}</h3>
        </div>
      </section>

      <header className="flex flex-col md:flex-row justify-between items-start md:items-end mb-10 gap-6">
        <div>
          <h1 className="text-5xl font-black italic uppercase tracking-tighter leading-none">
            Logística <span className="text-[#d4af37]">Real</span>
          </h1>
          <p className="text-zinc-600 text-[10px] font-bold uppercase tracking-[4px] mt-3">Gestión de flujo de trabajo en silla</p>
        </div>

        <div className="flex bg-zinc-900/50 p-1 rounded-2xl border border-zinc-800">
          {['todos', 'pendiente', 'confirmada'].map((status) => (
            <button
              key={status}
              onClick={() => setFilterStatus(status)}
              className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${
                filterStatus === status ? 'bg-[#d4af37] text-black' : 'text-zinc-500 hover:text-white'
              }`}
            >
              {status === 'confirmada' ? 'Listos' : status}
            </button>
          ))}
        </div>
      </header>

      {loading ? (
        <div className="py-20 text-center animate-pulse">
          <p className="text-zinc-700 font-black uppercase tracking-[5px]">Conectando a la central...</p>
        </div>
      ) : (
        <div className="bg-zinc-950 border border-zinc-900 rounded-[40px] overflow-hidden shadow-2xl">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-zinc-900/30">
                <th className="p-6 text-[#d4af37] text-[10px] font-black uppercase tracking-widest">Cliente</th>
                <th className="p-6 text-[#d4af37] text-[10px] font-black uppercase tracking-widest">Servicio Sugerido</th>
                <th className="p-6 text-[#d4af37] text-[10px] font-black uppercase tracking-widest">Horario</th>
                <th className="p-6 text-[#d4af37] text-[10px] font-black uppercase tracking-widest text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-900/50">
              {filteredApps.map((app) => (
                <tr key={app.id} className="hover:bg-zinc-900/20 transition-all group">
                  <td className="p-6">
                    <div className="flex flex-col">
                      <span className="font-black text-white uppercase text-sm tracking-tight">{app.clientName}</span>
                      <span className="text-[9px] text-zinc-600 mt-1 font-mono tracking-tighter">REF_{app.id.slice(-6).toUpperCase()}</span>
                    </div>
                  </td>
                  <td className="p-6">
                    <span className="text-[10px] font-black text-zinc-400 border border-zinc-800 px-3 py-1.5 rounded-lg uppercase italic group-hover:border-[#d4af37]/50 transition-colors">
                      {app.service}
                    </span>
                  </td>
                  <td className="p-6">
                    <div className="flex flex-col">
                      <span className="text-xs font-black text-white">{app.date}</span>
                      <span className="text-[10px] text-[#d4af37] font-bold tracking-widest">{app.time} HS</span>
                    </div>
                  </td>
                  <td className="p-6">
                    <div className="flex justify-end">
                      <select 
                        value={app.status} 
                        onChange={(e) => updateStatus(app.id, e.target.value)}
                        className={`text-[9px] font-black uppercase px-4 py-2.5 rounded-xl outline-none border-none cursor-pointer shadow-lg transition-all ${
                          app.status === 'confirmada' ? 'bg-green-600 text-white' : 
                          app.status === 'pendiente' ? 'bg-[#d4af37] text-black' : 'bg-red-600 text-white'
                        }`}
                      >
                        <option value="pendiente">⏳ Pendiente</option>
                        <option value="confirmada">✅ Completado</option>
                        <option value="cancelada">❌ Cancelar</option>
                      </select>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredApps.length === 0 && (
            <div className="py-32 text-center">
              <i className="bi bi-calendar-x text-4xl text-zinc-900 mb-4 block"></i>
              <p className="text-zinc-800 font-black uppercase tracking-[5px] text-xs">Sin registros para ti</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default BarberPanel;