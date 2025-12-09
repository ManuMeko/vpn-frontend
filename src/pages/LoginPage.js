import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiLock, FiUser, FiShield } from 'react-icons/fi';
import api from '../api';
import Button from '../components/Button';

function LoginPage() {
  const navigate = useNavigate();
  const [credentials, setCredentials] = useState({
    username: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setCredentials({ ...credentials, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await api.post('/api/auth/login/', credentials);
      localStorage.setItem('accessToken', res.data.access);
      localStorage.setItem('refreshToken', res.data.refresh);
      navigate('/dashboard');
    } catch (err) {
      console.error(err);
      setError('Usuario o contraseña incorrectos.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <header className="auth-header">
        <div className="auth-header-icon">
          <FiShield size={22} />
        </div>
        <div>
          <h1 className="auth-header-title">Acceso VPN corporativa</h1>
          <p className="auth-header-subtitle">
            Introduce tus credenciales para acceder al panel seguro.
          </p>
        </div>
      </header>

      {error && (
        <div className="alert alert-danger">
          <FiLock style={{ marginRight: '0.4rem', verticalAlign: 'middle' }} />
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="auth-form">
        <label>
          Nombre de usuario
          <input
            name="username"
            value={credentials.username}
            onChange={handleChange}
            autoComplete="username"
            required
          />
        </label>

        <label>
          Contraseña
          <input
            type="password"
            name="password"
            value={credentials.password}
            onChange={handleChange}
            autoComplete="current-password"
            required
          />
        </label>

        <Button
          type="submit"
          variant="primary"
          size="md"
          fullWidth
          loading={loading}
          leftIcon={!loading && <FiUser />}
        >
          Entrar
        </Button>
      </form>

      <p style={{ marginTop: '1rem', opacity: 0.8, fontSize: '0.85rem' }}>
        ¿Olvidaste tu contraseña?{' '}
        <span style={{ textDecoration: 'underline', cursor: 'pointer' }}>
          Recuperarla
        </span>
      </p>
    </div>
  );
}

export default LoginPage;
