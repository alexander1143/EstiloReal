import React, { createContext, useContext, useState, useEffect } from "react";
import { auth, db } from "../config/firebase"; 
import { onAuthStateChanged } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore"; // Cambiado getDoc por onSnapshot

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth debe ser usado dentro de un AuthProvider");
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribeFromFirestore = null;

    const unsubscribeFromAuth = onAuthStateChanged(auth, (currentUser) => {
      // Si hay un cambio en la autenticación, limpiamos la escucha previa de Firestore
      if (unsubscribeFromFirestore) unsubscribeFromFirestore();

      if (currentUser) {
        setUser(currentUser);

        // ✅ MEJORA: Escucha en TIEMPO REAL del rol
        // Si tú cambias el rol en el Panel Admin, la App del cliente se actualiza sola
        const docRef = doc(db, "users", currentUser.uid);
        
        unsubscribeFromFirestore = onSnapshot(docRef, (docSnap) => {
          if (docSnap.exists()) {
            setRole(docSnap.data().rol); // Mantenemos .rol como pediste
          } else {
            setRole('cliente'); // Rol por defecto
          }
          setLoading(false);
        }, (error) => {
          console.error("Error en tiempo real de Auth:", error);
          setLoading(false);
        });

      } else {
        setUser(null);
        setRole(null);
        setLoading(false);
      }
    });

    // Limpieza de ambas escuchas al desmontar el componente
    return () => {
      unsubscribeFromAuth();
      if (unsubscribeFromFirestore) unsubscribeFromFirestore();
    };
  }, []);

  const value = { user, role, loading };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};