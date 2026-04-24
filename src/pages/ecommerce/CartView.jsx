import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { db } from '../../config/firebase';
import { 
  collection, 
  serverTimestamp, 
  runTransaction, 
  doc 
} from 'firebase/firestore';

const CartView = () => {
  const { cart, cartTotal, removeFromCart, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isProcessing, setIsProcessing] = useState(false);

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    
    if (!user) {
      alert("Por favor, inicia sesión para finalizar tu pedido.");
      navigate('/login');
      return;
    }

    setIsProcessing(true);

    try {
      // TRANSACCIÓN ATÓMICA REFORZADA
      await runTransaction(db, async (transaction) => {
        const itemsToUpdate = [];

        // 1. Validar Stock en tiempo real
        for (const item of cart) {
          const productRef = doc(db, "products", item.id);
          const productSnap = await transaction.get(productRef);

          if (!productSnap.exists()) {
            throw new Error(`El producto ${item.name} ya no existe en base de datos.`);
          }

          const currentStock = Number(productSnap.data().stock) || 0;
          const requestedQty = Number(item.quantity) || 1;

          if (currentStock < requestedQty) {
            throw new Error(`Stock insuficiente para ${item.name}. (Disponibles: ${currentStock})`);
          }

          itemsToUpdate.push({ ref: productRef, newStock: currentStock - requestedQty });
        }

        // 2. Ejecutar descuentos de inventario
        itemsToUpdate.forEach(({ ref, newStock }) => {
          transaction.update(ref, { stock: newStock });
        });

        // 3. Crear el pedido (Estructura maestra para Admin y Cliente)
        const orderRef = doc(collection(db, "orders"));
        transaction.set(orderRef, {
          userId: user.uid, // Campo clave para el ClientDashboard
          userName: user.displayName || user.email.split('@')[0].toUpperCase(),
          userEmail: user.email,
          items: cart.map(item => ({
            id: item.id,
            name: item.name,
            price: Number(item.price),
            quantity: Number(item.quantity) || 1,
            category: item.category || 'General'
          })),
          total: Number(cartTotal), // Guardado como número para estadísticas del Admin
          status: 'pendiente',
          createdAt: serverTimestamp(),
        });
      });

      alert("¡Compra exitosa! Tu pedido está en camino.");
      clearCart();
      navigate('/cliente'); 
    } catch (error) {
      console.error("Error en checkout:", error);
      alert(error.message || "Hubo un problema al procesar tu compra.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white p-6 md:p-20 animate-fadeIn font-poppins">
      <div className="max-w-5xl mx-auto">
        <header className="flex flex-col md:flex-row justify-between items-start md:items-end mb-12 gap-4">
          <div>
            <h2 className="text-5xl md:text-7xl font-black italic uppercase tracking-tighter">
              Tu <span className="text-[#d4af37]">Bolsa</span>
            </h2>
            <div className="flex items-center gap-2 mt-2 text-zinc-500">
              <span className="w-8 h-[1px] bg-[#d4af37]"></span>
              <p className="text-[10px] uppercase tracking-[4px] font-bold">Resumen de selección premium</p>
            </div>
          </div>
          <button 
            onClick={() => navigate('/tienda')}
            className="group flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-zinc-400 hover:text-white transition-all"
          >
            <span className="group-hover:-translate-x-1 transition-transform">←</span> Volver a la tienda
          </button>
        </header>

        {cart.length === 0 ? (
          <div className="text-center py-32 bg-zinc-950/30 rounded-[40px] border border-zinc-900 shadow-2xl">
            <div className="bg-zinc-900 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
              <i className="bi bi-cart-x text-3xl text-zinc-700"></i>
            </div>
            <p className="text-zinc-500 uppercase font-bold tracking-[5px] mb-8 text-xs">No hay productos seleccionados</p>
            <button 
              onClick={() => navigate('/tienda')}
              className="bg-[#d4af37] text-black px-12 py-4 rounded-2xl font-black uppercase text-[10px] hover:bg-white transition-all shadow-lg"
            >
              Ir a la tienda
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            
            {/* IZQUIERDA: LISTA DE PRODUCTOS */}
            <div className="lg:col-span-7 flex flex-col gap-6">
              {cart.map((item) => (
                <div key={item.id} className="relative flex items-center gap-6 bg-zinc-950 p-6 rounded-[32px] border border-zinc-900 group hover:border-[#d4af37]/40 transition-all">
                  <div className="w-24 h-24 bg-zinc-900 rounded-2xl overflow-hidden flex-shrink-0 border border-zinc-800">
                    <img src={item.image} alt={item.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 opacity-90 group-hover:opacity-100" />
                  </div>
                  
                  <div className="flex-1">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[8px] font-black uppercase tracking-widest text-[#d4af37]/70 bg-[#d4af37]/10 px-2 py-0.5 rounded-md">{item.category}</span>
                        <h4 className="font-black uppercase text-base tracking-tight mt-1">{item.name}</h4>
                      </div>
                      <button 
                        onClick={() => removeFromCart(item.id)}
                        className="text-zinc-800 hover:text-red-500 transition-colors"
                      >
                        <i className="bi bi-trash3 text-lg"></i>
                      </button>
                    </div>
                    
                    <div className="flex justify-between items-end mt-4">
                      <div className="text-zinc-500 text-[10px] font-black uppercase">
                        CANTIDAD: <span className="text-white ml-1">{item.quantity || 1}</span>
                      </div>
                      <p className="text-white font-black text-lg">${Number(item.price).toLocaleString()}</p>
                    </div>
                  </div>
                </div>
              ))}
              
              <button 
                onClick={clearCart}
                className="text-zinc-700 text-[9px] font-black uppercase tracking-[4px] mt-4 hover:text-white transition-all flex items-center gap-2"
              >
                <i className="bi bi-trash"></i> Vaciar mi bolsa
              </button>
            </div>

            {/* DERECHA: RESUMEN Y CHECKOUT */}
            <div className="lg:col-span-5">
              <div className="bg-[#d4af37] p-10 rounded-[48px] text-black sticky top-28 shadow-2xl">
                <h3 className="font-black uppercase tracking-widest text-xs mb-8 border-b border-black/10 pb-4 italic">Resumen de Orden</h3>
                
                <div className="space-y-4 mb-10">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-bold uppercase tracking-tight opacity-70">Total Parcial</span>
                    <span className="font-black text-base">${cartTotal.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-bold uppercase tracking-tight opacity-70">Impuestos y Tasas</span>
                    <span className="text-[10px] font-black uppercase italic">Incluidos</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-bold uppercase tracking-tight opacity-70">Método de Entrega</span>
                    <span className="text-[9px] font-black uppercase bg-black text-[#d4af37] px-3 py-1 rounded-full">Recogida Local</span>
                  </div>
                </div>

                <div className="flex justify-between items-end mb-10 pt-8 border-t border-black/10">
                  <span className="text-xs font-black uppercase italic">Total a Pagar</span>
                  <span className="text-5xl font-black leading-none tracking-tighter">${cartTotal.toLocaleString()}</span>
                </div>

                <button 
                  onClick={handleCheckout}
                  disabled={isProcessing}
                  className={`group relative w-full py-6 rounded-2xl font-black uppercase text-xs tracking-[2px] transition-all overflow-hidden ${
                    isProcessing 
                    ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed' 
                    : 'bg-black text-[#d4af37] hover:bg-white hover:text-black active:scale-95 shadow-xl'
                  }`}
                >
                  <span className="relative z-10">
                    {isProcessing ? 'Procesando...' : 'Confirmar y Pagar'}
                  </span>
                </button>

                <p className="text-[8px] font-bold uppercase text-center mt-8 opacity-60 leading-relaxed px-4">
                  * Al confirmar, se reservará el stock de tus productos y se generará una orden inmediata en EstiloReal360.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CartView;