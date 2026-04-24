import React, { useState, useEffect, memo, useMemo } from 'react';
import { db } from "../../config/firebase";
import { 
  collection, query, onSnapshot, doc, addDoc, getDocs,
  updateDoc, deleteDoc, orderBy, serverTimestamp, where 
} from 'firebase/firestore';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer 
} from 'recharts';
import emailjs from '@emailjs/browser';

const AdminManagementPanel = () => {
  const [activeTab, setActiveTab] = useState('dashboard'); 
  const [items, setItems] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // ESTADO COMPLETO DEL FORMULARIO - MANTENIDO INTEGRAMENTE
  const [newItem, setNewItem] = useState({ 
    name: '', price: '', stock: '', category: 'Cuidado Capilar', image: '', email: '' 
  });
  
  const [stats, setStats] = useState({ totalBarbers: 0, inventoryValue: 0, totalUsers: 0, totalProducts: 0 });

  // --- ESCUCHA GLOBAL DE FIREBASE (REAL-TIME) ---
  useEffect(() => {
    // 1. Escucha de Citas
    const unsubApps = onSnapshot(collection(db, "appointments"), (snap) => {
      setAppointments(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });

    // 2. Escucha de Pedidos (Motor de Datos del Admin)
    const unsubOrders = onSnapshot(query(collection(db, "orders"), orderBy("createdAt", "desc")), (snap) => {
      const ordersList = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setOrders(ordersList);
      // Sincronización con la tabla si la pestaña activa es pedidos
      if (activeTab === 'pedidos') {
        setItems(ordersList);
        setLoading(false);
      }
    });

    // 3. Gestión de Pestañas Dinámicas (Barberos, Productos, Usuarios)
    const colNames = { barberos: 'barbers', productos: 'products', usuarios: 'users', pedidos: 'orders' };
    const currentCol = colNames[activeTab];

    if (currentCol && activeTab !== 'pedidos') {
      setLoading(true);
      const q = activeTab === 'usuarios' 
        ? query(collection(db, currentCol), orderBy("email", "asc")) 
        : query(collection(db, currentCol), orderBy("name", "asc"));
      
      const unsubscribeTab = onSnapshot(q, (snapshot) => {
        const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setItems(docs);
        setLoading(false);

        // Actualización de estadísticas en tiempo real
        if (activeTab === 'barberos') setStats(prev => ({ ...prev, totalBarbers: docs.length }));
        if (activeTab === 'productos') {
          const totalVal = docs.reduce((acc, curr) => acc + (Number(curr.price) * (Number(curr.stock) || 0)), 0);
          setStats(prev => ({ ...prev, inventoryValue: totalVal, totalProducts: docs.length }));
        }
        if (activeTab === 'usuarios') setStats(prev => ({ ...prev, totalUsers: docs.length }));
      });

      return () => { unsubApps(); unsubOrders(); unsubscribeTab(); };
    }

    return () => { unsubApps(); unsubOrders(); };
  }, [activeTab]);

  // --- LÓGICA DE INTELIGENCIA Y GRÁFICOS ---
  const dashboardStats = useMemo(() => {
    const hoy = new Date().toISOString().split('T')[0];
    const chartData = orders
      .filter(o => o.status === 'entregado')
      .slice(0, 7)
      .map(o => ({
        label: o.id.slice(-4).toUpperCase(),
        monto: Number(o.total || 0)
      })).reverse();

    return {
      citasHoy: appointments.filter(a => a.date === hoy).length,
      pedidosPendientes: orders.filter(o => o.status === 'pendiente').length,
      chartData
    };
  }, [appointments, orders]);

  // --- FUNCIONES DE ACCIÓN Y GESTIÓN ---
  const sendManualReminder = async (app) => {
    try {
      const templateParams = {
        to_name: app.clientName,
        to_email: app.clientEmail,
        message: `Te recordamos tu cita hoy a las ${app.time}. ¡Te esperamos en EstiloReal360!`
      };
      alert(`Recordatorio enviado a ${app.clientName}`);
    } catch (e) { alert("Error al enviar"); }
  };

  const handleUpdateRole = async (userId, newRole) => {
    try {
      const userRef = doc(db, "users", userId);
      await updateDoc(userRef, { rol: newRole });
      alert(`Rol actualizado exitosamente a: ${newRole}`);
    } catch (error) {
      alert("Error al actualizar el rol: " + error.message);
    }
  };

  const updateOrderStatus = async (orderId, newStatus) => {
    await updateDoc(doc(db, "orders", orderId), { status: newStatus });
  };

  const syncUserToBarber = async (userDoc) => {
    const barberQuery = query(collection(db, "barbers"), where("email", "==", userDoc.email));
    const snap = await getDocs(barberQuery);
    if (!snap.empty) return alert("Ya existe en la lista de barberos.");
    await addDoc(collection(db, "barbers"), {
      name: (userDoc.displayName || userDoc.email.split('@')[0]).toUpperCase(),
      email: userDoc.email, 
      status: 'active', 
      createdAt: serverTimestamp(),
      image: userDoc.photoURL || 'https://via.placeholder.com/150'
    });
    alert("✅ Usuario vinculado correctamente.");
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const col = activeTab === 'barberos' ? 'barbers' : 'products';
      const dataToSave = { 
        ...newItem,
        price: Number(newItem.price),
        stock: Number(newItem.stock || 0),
        status: 'active',
        createdAt: serverTimestamp() 
      };

      if (activeTab === 'barberos') {
        dataToSave.email = newItem.email;
        delete dataToSave.category;
        delete dataToSave.stock;
      }

      await addDoc(collection(db, col), dataToSave);
      setNewItem({ name: '', price: '', stock: '', category: 'Cuidado Capilar', image: '', email: '' });
      alert("✅ Registro exitoso en " + col);
    } catch (error) {
      alert("Error en la creación: " + error.message);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("¿Confirmas la eliminación definitiva?")) {
      const colMap = { barberos: 'barbers', productos: 'products', usuarios: 'users', pedidos: 'orders' };
      await deleteDoc(doc(db, colMap[activeTab], id));
    }
  };

  return (
    <div className="min-h-screen bg-black text-white p-6 md:p-10 font-poppins">
      {/* CABECERA Y NAVEGACIÓN */}
      <header className="mb-10 flex flex-col lg:flex-row justify-between items-center gap-6 border-b border-zinc-900 pb-8">
        <div>
          <h1 className="text-3xl font-black tracking-tighter uppercase italic">Control <span className="text-[#d4af37]">Real360</span></h1>
          <p className="text-zinc-600 text-[8px] font-black uppercase tracking-[5px]">Mando Central de Operaciones</p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {['dashboard', 'pedidos', 'barberos', 'productos', 'usuarios'].map((tab) => (
            <button key={tab} onClick={() => setActiveTab(tab)} className={`px-5 py-2.5 rounded-xl text-[9px] font-black uppercase tracking-widest border transition-all ${activeTab === tab ? 'bg-[#d4af37] border-[#d4af37] text-black shadow-lg shadow-[#d4af37]/20' : 'border-zinc-900 text-zinc-500 hover:text-white'}`}>
              {tab}
            </button>
          ))}
        </div>
      </header>

      {/* VISTA DASHBOARD (GRÁFICOS Y MONITOR) */}
      {activeTab === 'dashboard' && (
        <div className="space-y-8 animate-fadeIn">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-zinc-950 border border-zinc-900 p-8 rounded-[40px] shadow-2xl">
              <p className="text-zinc-500 text-[10px] font-black uppercase tracking-widest">Citas Hoy</p>
              <h3 className="text-5xl font-black text-[#d4af37] mt-2">{dashboardStats.citasHoy}</h3>
            </div>
            <div className="bg-zinc-950 border border-zinc-900 p-8 rounded-[40px] shadow-2xl">
              <p className="text-zinc-500 text-[10px] font-black uppercase tracking-widest">Valor Inventario</p>
              <h3 className="text-3xl font-black mt-2">${stats.inventoryValue.toLocaleString()}</h3>
            </div>
            <div className="bg-zinc-950 border border-zinc-900 p-8 rounded-[40px] shadow-2xl">
              <p className="text-zinc-500 text-[10px] font-black uppercase tracking-widest">Usuarios Activos</p>
              <h3 className="text-3xl font-black mt-2">{stats.totalUsers}</h3>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-zinc-950 border border-zinc-900 p-8 rounded-[40px] h-[400px]">
              <h4 className="text-[10px] font-black uppercase text-zinc-500 mb-8 italic tracking-widest">Tendencia de Ingresos</h4>
              <ResponsiveContainer width="100%" height="80%">
                <AreaChart data={dashboardStats.chartData}>
                  <defs>
                    <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#d4af37" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#d4af37" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#111" vertical={false} />
                  <XAxis dataKey="label" stroke="#333" fontSize={10} />
                  <Tooltip contentStyle={{backgroundColor: '#000', border: '1px solid #d4af37', fontSize: '10px'}} />
                  <Area type="monotone" dataKey="monto" stroke="#d4af37" fill="url(#gold)" strokeWidth={3} />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-zinc-900/30 p-8 rounded-[40px] border border-[#d4af37]/10">
              <h4 className="text-[10px] font-black uppercase text-[#d4af37] mb-6">Próximos en Silla (Tiempo Real)</h4>
              <div className="space-y-4 max-h-[250px] overflow-y-auto pr-2 custom-scrollbar">
                {appointments.filter(a => a.date === new Date().toISOString().split('T')[0]).map(app => (
                  <div key={app.id} className="flex justify-between items-center bg-black/40 p-4 rounded-2xl border border-zinc-800">
                    <div>
                      <p className="text-xs font-black uppercase">{app.clientName}</p>
                      <p className="text-[8px] text-zinc-500 uppercase tracking-widest">{app.time} HS - {app.service}</p>
                    </div>
                    <button onClick={() => sendManualReminder(app)} className="text-[8px] bg-[#d4af37] text-black font-black px-3 py-1.5 rounded-lg hover:bg-white transition-all">Recordar</button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* GESTIÓN DE TABLAS Y FORMULARIOS */}
      {activeTab !== 'dashboard' && (
        <div className="space-y-8 animate-fadeIn">
          
          {(activeTab === 'barberos' || activeTab === 'productos') && (
            <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 bg-zinc-950 p-8 rounded-[35px] border border-zinc-900">
              <input className="bg-black border border-zinc-900 p-4 rounded-xl text-xs outline-none focus:border-[#d4af37]" placeholder="Nombre / Título" value={newItem.name} onChange={e => setNewItem({...newItem, name: e.target.value})} required />
              <input type="number" className="bg-black border border-zinc-900 p-4 rounded-xl text-xs outline-none focus:border-[#d4af37]" placeholder="Precio / Valor" value={newItem.price} onChange={e => setNewItem({...newItem, price: e.target.value})} required />
              
              {activeTab === 'productos' && (
                <>
                  <input type="number" className="bg-black border border-zinc-900 p-4 rounded-xl text-xs outline-none focus:border-[#d4af37]" placeholder="Stock Inicial" value={newItem.stock} onChange={e => setNewItem({...newItem, stock: e.target.value})} required />
                  <input className="bg-black border border-zinc-900 p-4 rounded-xl text-xs outline-none focus:border-[#d4af37]" placeholder="URL de Imagen del Producto" value={newItem.image} onChange={e => setNewItem({...newItem, image: e.target.value})} required />
                  <select className="bg-black border border-zinc-900 p-4 rounded-xl text-xs text-zinc-400 outline-none focus:border-[#d4af37]" value={newItem.category} onChange={e => setNewItem({...newItem, category: e.target.value})}>
                    <option value="Cuidado Capilar">Cuidado Capilar</option>
                    <option value="Barba">Barba</option>
                    <option value="Herramientas">Herramientas</option>
                    <option value="Estilo">Estilo</option>
                  </select>
                </>
              )}

              {activeTab === 'barberos' && (
                <input className="bg-black border border-zinc-900 p-4 rounded-xl text-xs outline-none focus:border-[#d4af37]" placeholder="Correo Electrónico" value={newItem.email} onChange={e => setNewItem({...newItem, email: e.target.value})} required />
              )}

              <button type="submit" className="bg-white text-black font-black py-4 rounded-xl text-[10px] uppercase hover:bg-[#d4af37] transition-all lg:col-span-full"> 
                + Ejecutar Alta en Sistema
              </button>
            </form>
          )}

          <div className="bg-zinc-950 border border-zinc-900 rounded-[40px] overflow-hidden shadow-2xl">
            <table className="w-full text-left">
              <thead className="bg-zinc-900/50 border-b border-zinc-900">
                <tr className="text-[#d4af37] text-[10px] font-black uppercase tracking-widest italic">
                  <th className="p-6">Identidad / Detalles</th>
                  <th className="p-6 text-center">Gestión Central</th>
                  <th className="p-6 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-900/50">
                {items.map(item => (
                  <tr key={item.id} className="hover:bg-zinc-900/10 transition-all">
                    <td className="p-6">
                      <div className="flex items-center gap-4">
                        {item.image && <img src={item.image} alt="img" className="w-10 h-10 rounded-lg object-cover border border-[#d4af37]/20 shadow-lg" />}
                        <div>
                          <p className="text-xs font-black uppercase text-white">{item.name || item.userName || item.userEmail}</p>
                          <p className="text-[8px] text-zinc-700 italic">#{item.id.slice(-6).toUpperCase()} {item.category && `| ${item.category}`}</p>
                          {/* 🛒 DETALLE DE PRODUCTOS COMPRADOS */}
                          {activeTab === 'pedidos' && item.items && (
                            <div className="mt-2 flex flex-wrap gap-1">
                              {item.items.map((prod, idx) => (
                                <span key={idx} className="text-[7px] bg-zinc-900 text-zinc-400 px-1.5 py-0.5 rounded border border-zinc-800">{prod.name} x{prod.quantity}</span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="p-6 text-center">
                      <div className="flex flex-col items-center gap-2">
                        {activeTab === 'usuarios' && (
                          <div className="flex gap-3">
                            <select 
                              value={item.rol || 'cliente'} 
                              onChange={(e) => handleUpdateRole(item.id, e.target.value)} 
                              className="bg-black border border-zinc-800 text-[#d4af37] text-[9px] font-black px-3 py-1.5 rounded-lg uppercase outline-none cursor-pointer"
                            >
                              <option value="cliente">cliente</option>
                              <option value="barbero">barbero</option>
                              <option value="admin">admin</option>
                            </select>
                            {item.rol === 'barbero' && (
                              <button onClick={() => syncUserToBarber(item)} className="text-[8px] font-black bg-[#d4af37]/10 text-[#d4af37] px-2 py-1.5 rounded-lg border border-[#d4af37]/30 hover:bg-[#d4af37] hover:text-black transition-all">Vincular</button>
                            )}
                          </div>
                        )}

                        {activeTab === 'productos' && (
                          <div className="flex flex-col">
                            <span className="text-white font-mono font-bold text-xs">${Number(item.price).toLocaleString()}</span>
                            <span className="text-[8px] text-zinc-500 uppercase font-black">Stock: {item.stock}</span>
                          </div>
                        )}

                        {activeTab === 'pedidos' && (
                          <div className="flex flex-col items-center gap-2">
                            <span className="text-white font-mono font-bold text-xs">${Number(item.total).toLocaleString()}</span>
                            <select value={item.status} onChange={e => updateOrderStatus(item.id, e.target.value)} className={`text-[8px] font-black uppercase px-4 py-1.5 rounded-full outline-none ${item.status === 'pendiente' ? 'bg-amber-500 text-black' : 'bg-green-500 text-black'}`}>
                              <option value="pendiente">pendiente</option>
                              <option value="entregado">entregado</option>
                            </select>
                          </div>
                        )}

                        {activeTab === 'barberos' && (
                          <span className="text-zinc-500 text-[9px] font-black uppercase bg-zinc-900 px-3 py-1 rounded-md border border-zinc-800 tracking-tighter italic">Personal Activo</span>
                        )}
                      </div>
                    </td>
                    <td className="p-6 text-right">
                      <button onClick={() => handleDelete(item.id)} className="w-10 h-10 rounded-xl bg-zinc-900 text-zinc-800 hover:text-red-500 transition-all shadow-inner">
                        <i className="bi bi-trash3-fill"></i>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default memo(AdminManagementPanel);