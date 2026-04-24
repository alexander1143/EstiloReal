import React, { useState, useEffect } from 'react';
import { db } from '../../config/firebase';
import { collection, query, onSnapshot, where } from 'firebase/firestore'; // 🔴 Quitamos orderBy de Firebase
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';

const Store = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('Todos');
  const { role } = useAuth();
  const { addToCart } = useCart();

  const categories = ['Todos', 'Cuidado Capilar', 'Barba', 'Máquinas', 'Accesorios'];

  useEffect(() => {
    // HOTFIX: Consulta simplificada para evitar el error de índice compuesto
    const q = query(
      collection(db, "products"), 
      where("status", "==", "active")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      //ORDENAMIENTO LOCAL: Ordenamos por fecha en el cliente
      const sortedDocs = docs.sort((a, b) => {
        const dateA = a.createdAt?.seconds || 0;
        const dateB = b.createdAt?.seconds || 0;
        return dateB - dateA; // Los más nuevos primero
      });

      setProducts(sortedDocs);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const filteredProducts = filter === 'Todos' 
    ? products 
    : products.filter(p => p.category === filter);

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-[#d4af37]"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white pb-20">
      {/* Hero Section */}
      <div className="relative h-[300px] flex items-center justify-center overflow-hidden border-b border-zinc-900">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1503951914875-452162b0f3f1?q=80&w=2070')] bg-cover bg-center opacity-30"></div>
        <div className="relative z-10 text-center">
          <h1 className="text-5xl font-black tracking-tighter uppercase italic">
            EstiloReal <span className="text-[#d4af37]">Store</span>
          </h1>
          <p className="text-zinc-500 text-xs font-bold tracking-[4px] uppercase mt-2">Productos de alta gama para caballeros</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 mt-10">
        {/* Filtros */}
        <div className="flex flex-wrap gap-3 justify-center mb-12">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              className={`px-6 py-2 rounded-full text-[10px] font-black uppercase tracking-widest transition-all ${
                filter === cat 
                ? 'bg-[#d4af37] text-black shadow-lg shadow-yellow-600/20' 
                : 'bg-zinc-950 text-zinc-500 border border-zinc-900 hover:border-[#d4af37]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Grid */}
        {filteredProducts.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-zinc-900 rounded-3xl">
            <p className="text-zinc-600 uppercase font-bold text-sm tracking-widest">No hay productos en esta categoría</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {filteredProducts.map((product) => (
              <div key={product.id} className="group relative bg-zinc-950 border border-zinc-900 rounded-2xl overflow-hidden hover:border-[#d4af37]/50 transition-all duration-500">
                {product.stock <= 3 && product.stock > 0 && (
                  <span className="absolute top-4 left-4 z-20 bg-red-600 text-white text-[8px] font-black px-2 py-1 rounded uppercase tracking-tighter">Últimas unidades</span>
                )}
                
                <div className="relative h-64 overflow-hidden bg-zinc-900">
                  <img 
                    src={product.image || 'https://via.placeholder.com/400'} 
                    alt={product.name}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 opacity-80 group-hover:opacity-100"
                  />
                  <div className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <button 
                      onClick={() => addToCart(product)}
                      className="bg-[#d4af37] text-black p-4 rounded-full shadow-2xl transform translate-y-4 group-hover:translate-y-0 transition-transform duration-500 active:scale-90"
                    >
                      <i className="bi bi-cart-plus-fill text-xl"></i>
                    </button>
                  </div>
                </div>

                <div className="p-6">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <p className="text-[#d4af37] text-[9px] font-black uppercase tracking-widest mb-1">{product.category}</p>
                      <h3 className="text-white font-bold uppercase text-sm leading-tight">{product.name}</h3>
                    </div>
                  </div>
                  
                  <div className="mt-4 flex items-center justify-between">
                    <span className="text-xl font-black text-white">
                      ${Number(product.price).toLocaleString()}
                    </span>
                    <span className="text-zinc-600 text-[10px] font-bold uppercase">Stock: {product.stock || 0}</span>
                  </div>

                  {role === 'cliente' && (
                    <button 
                      onClick={() => addToCart(product)}
                      className="w-full mt-6 py-3 bg-zinc-900 border border-zinc-800 text-white text-[10px] font-black uppercase tracking-widest hover:bg-white hover:text-black transition-all rounded-lg active:scale-95"
                    >
                      Añadir al Carrito
                    </button>
                  )}
                  {role === 'admin' && (
                    <button className="w-full mt-6 py-3 bg-zinc-900/50 border border-dashed border-zinc-800 text-zinc-500 text-[10px] font-black uppercase tracking-widest cursor-default rounded-lg">
                      Vista de Administrador
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <footer className="max-w-7xl mx-auto px-6 mt-32 pt-10 border-t border-zinc-900 text-center text-zinc-700">
        <p className="text-[10px] font-bold tracking-[3px] uppercase">© 2026 EstiloReal360 - Quality Grooming Gear</p>
      </footer>
    </div>
  );
};

export default Store;