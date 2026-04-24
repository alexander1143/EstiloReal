import React, { useMemo } from 'react';

const ScheduleHeatmap = ({ appointments }) => {
  const days = ['Dom', 'Lun', 'Mar', 'Mie', 'Jue', 'Vie', 'Sab'];
  const hours = Array.from({ length: 13 }, (_, i) => i + 8); // De 8:00 a 20:00

  // Procesamos los datos para crear la matriz de calor
  const heatmapData = useMemo(() => {
    // Inicializar matriz 7x13 con ceros
    const matrix = Array(7).fill(0).map(() => Array(13).fill(0));
    
    appointments.forEach(app => {
      if (!app.date || !app.time) return;
      
      const dateObj = new Date(app.date);
      const dayIndex = dateObj.getDay(); // 0-6
      const hour = parseInt(app.time.split(':')[0]); // Extraer hora (ej: "14:30" -> 14)
      
      if (hour >= 8 && hour <= 20) {
        matrix[dayIndex][hour - 8] += 1;
      }
    });
    
    return matrix;
  }, [appointments]);

  // Función para determinar el color según la intensidad (0 a 10+ citas)
  const getIntensityClass = (count) => {
    if (count === 0) return 'bg-zinc-900/30';
    if (count < 2) return 'bg-[#d4af37]/20';
    if (count < 4) return 'bg-[#d4af37]/40';
    if (count < 6) return 'bg-[#d4af37]/60 text-black';
    return 'bg-[#d4af37] text-black font-bold';
  };

  return (
    <div className="bg-zinc-950 p-8 rounded-[40px] border border-zinc-900 shadow-2xl overflow-x-auto">
      <div className="min-w-[800px]">
        {/* Cabecera de Horas */}
        <div className="grid grid-cols-8 mb-4">
          <div className="text-[10px] font-black text-zinc-700 uppercase italic">Horarios</div>
          {hours.map(h => (
            <div key={h} className="text-[10px] font-black text-zinc-500 text-center uppercase tracking-tighter">
              {h}:00
            </div>
          ))}
        </div>

        {/* Filas de Días */}
        <div className="flex flex-col gap-2">
          {days.map((day, dIdx) => (
            <div key={day} className="grid grid-cols-8 gap-2 items-center">
              <div className="text-[10px] font-black text-[#d4af37] uppercase tracking-widest">{day}</div>
              {hours.map((h, hIdx) => {
                const count = heatmapData[dIdx][hIdx];
                return (
                  <div 
                    key={`${day}-${h}`}
                    className={`h-10 rounded-xl flex items-center justify-center text-[10px] transition-all duration-500 group relative ${getIntensityClass(count)}`}
                  >
                    {count > 0 && count}
                    
                    {/* Tooltip al pasar el mouse */}
                    <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-white text-black text-[8px] font-black px-2 py-1 rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50">
                      {count} CITAS EL {day.toUpperCase()} A LAS {h}:00
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-8 flex items-center justify-center gap-6 border-t border-zinc-900 pt-6">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded bg-zinc-900"></div>
          <span className="text-[8px] text-zinc-500 font-bold uppercase">Sin Citas</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded bg-[#d4af37]/40"></div>
          <span className="text-[8px] text-zinc-500 font-bold uppercase">Poco Flujo</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded bg-[#d4af37]"></div>
          <span className="text-[8px] text-zinc-500 font-bold uppercase">Pico Real</span>
        </div>
      </div>
    </div>
  );
};

export default ScheduleHeatmap;