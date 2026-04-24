import React from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { auth } from '../../config/firebase';
import { signOut } from 'firebase/auth';
import Logo from '../assets/logo.png'; 

const Navbar = () => {
  const { user, role, loading } = useAuth();
  const { cartCount } = useCart();
  const navigate = useNavigate();
  const location = useLocation();

  if (loading) return null;

  const handleLogout = async () => {
    if (window.confirm("¿Cerrar sesión en EstiloReal360?")) {
      try {
        await signOut(auth);
        navigate('/login');
      } catch (error) {
        console.error("Error al cerrar sesión", error);
      }
    }
  };

  return (
    <nav style={styles.nav}>
      <div 
        style={styles.logoContainer} 
        onClick={() => user ? navigate(`/${role}`) : navigate('/')}
      >
        <img src={Logo} alt='EstiloReal360 Logo' style={styles.logo} />
      </div>

      <div style={styles.linksContainer}>
        <ul style={styles.ul}>
          <li><Link to="/" style={styles.a}>Inicio</Link></li>
          
          {(role === 'cliente' || role === 'admin') && (
            <li>
              <Link to="/tienda" style={{
                ...styles.goldLink, 
                color: location.pathname === '/tienda' ? '#fff' : '#d4af37',
                borderBottom: location.pathname === '/tienda' ? '2px solid #d4af37' : 'none',
                paddingBottom: '5px'
              }}>
                Tienda
              </Link>
            </li>
          )}

          {user && role === 'cliente' && (
            <li>
              <Link to="/cliente" style={{
                ...styles.a, 
                color: location.pathname === '/cliente' ? '#fff' : '#888'
              }}>
                MI AGENDA
              </Link>
            </li>
          )}

          {user && role === 'admin' && (
            <li><Link to="/admin" style={styles.goldLink}>Panel Admin</Link></li>
          )}

          {user && role === 'barbero' && (
            <li><Link to="/barbero" style={styles.goldLink}>Panel Barbero</Link></li>
          )}
        </ul>
      </div>

      <div style={styles.actionsContainer}>
        {user ? (
          <div style={styles.userSection}>
            <div style={styles.userInfo}>
              <span style={styles.userEmail}>{user.email?.split('@')[0]}</span>
              <span style={styles.roleTag}>{role}</span>
            </div>

            {(role === 'cliente' || role === 'admin') && (
              <div 
                style={{
                  ...styles.cartWrapper, 
                  border: cartCount > 0 ? '1px solid #d4af37' : '1px solid transparent',
                  borderRadius: '12px'
                }} 
                onClick={() => navigate('/carrito')}
              >
                <i className="bi bi-cart3" style={{
                  ...styles.cartIcon,
                  color: cartCount > 0 ? '#d4af37' : '#fff'
                }}></i>
                {cartCount > 0 && (
                  <span style={styles.cartBadge}>{cartCount}</span>
                )}
              </div>
            )}

            <button style={styles.logoutBtn} onClick={handleLogout} title="Salir">
              <i className="bi bi-box-arrow-right"></i>
            </button>
          </div>
        ) : (
          <button style={styles.button} onClick={() => navigate('/login')}>INGRESAR</button>
        )}
      </div>
    </nav>
  );
};

const styles = {
  nav: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '0 50px', backgroundColor: '#000', color: '#fff', height: '85px',
    position: 'sticky', top: 0, zIndex: 1000, borderBottom: '1px solid #1a1a1a',
  },
  logoContainer: { display: 'flex', alignItems: 'center', cursor: 'pointer' },
  logo: { height: '55px', transition: 'transform 0.3s' },
  linksContainer: { flex: 1, display: 'flex', justifyContent: 'center' },
  ul: { display: 'flex', listStyle: 'none', gap: '35px', margin: 0, padding: 0, alignItems: 'center' },
  a: { color: '#888', textDecoration: 'none', fontSize: '0.75rem', fontWeight: '700', letterSpacing: '2px', textTransform: 'uppercase' },
  goldLink: { color: '#d4af37', textDecoration: 'none', fontSize: '0.75rem', fontWeight: '700', letterSpacing: '2px', textTransform: 'uppercase' },
  actionsContainer: { display: 'flex', alignItems: 'center', gap: '20px' },
  userSection: { 
    display: 'flex', alignItems: 'center', gap: '15px', 
    backgroundColor: '#0a0a0a', padding: '5px 10px 5px 20px', 
    borderRadius: '50px', border: '1px solid #222' 
  },
  userInfo: { display: 'flex', flexDirection: 'column', alignItems: 'flex-end' },
  userEmail: { fontSize: '0.7rem', fontWeight: 'bold', color: '#fff' },
  roleTag: { fontSize: '0.55rem', color: '#d4af37', fontWeight: '800', textTransform: 'uppercase' },
  
  cartWrapper: { 
    position: 'relative', 
    cursor: 'pointer', 
    display: 'flex', 
    alignItems: 'center', 
    padding: '8px 12px',
    transition: 'all 0.3s ease'
  },
  cartIcon: { fontSize: '1.2rem', transition: 'color 0.3s ease' },
  cartBadge: {
    position: 'absolute', top: '-5px', right: '-5px',
    backgroundColor: '#d4af37', color: '#000',
    fontSize: '0.6rem', fontStyle: 'normal', fontWeight: '900',
    width: '16px', height: '16px',
    borderRadius: '50%', display: 'flex',
    justifyContent: 'center', alignItems: 'center',
    border: '1px solid #000'
  },

  logoutBtn: { backgroundColor: '#d4af37', border: 'none', color: '#000', cursor: 'pointer', width: '35px', height: '35px', borderRadius: '50%', display: 'flex', justifyContent: 'center', alignItems: 'center' },
  button: { padding: '10px 25px', backgroundColor: '#fff', color: '#000', border: 'none', fontWeight: '900', cursor: 'pointer', fontSize: '0.7rem', borderRadius: '4px' }
};

export default Navbar;