import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChefHat, Eye, EyeOff } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { authApi } from '../../api/auth.js';
import { useToast } from '../common/Toast.jsx';
import { establishAuthenticatedSession } from '../../auth/sessionBoundary.js';
import styles from './AuthPage.module.css';

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const notify = useToast();
  const mutation = useMutation({
    mutationFn: (credentials) => isRegister ? authApi.register(credentials) : authApi.login(credentials),
    onSuccess: (result) => {
      establishAuthenticatedSession(queryClient, result.data?.user ?? result.user);
      notify(isRegister ? 'Your kitchen is ready.' : 'Welcome back.');
      navigate(location.state?.from?.pathname ?? '/', { replace: true });
    },
    onError: (reason) => setError(reason.message),
  });

  useEffect(() => {
    if (import.meta.env.DEV && new URLSearchParams(location.search).has('demo')) {
      setEmail('demo@usefirst.test');
      setPassword('Demo12345');
    }
  }, [location.search]);

  function submit(event) {
    event.preventDefault();
    setError('');
    if (isRegister && name.trim().length < 2) return setError('Name must be at least 2 characters.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError('Enter a valid email address.');
    if (isRegister && (password.length < 8 || password.length > 72 || !/[A-Za-z]/.test(password) || !/\d/.test(password))) {
      return setError('Use 8–72 characters with at least one letter and one number.');
    }
    mutation.mutate(isRegister ? { name: name.trim(), email, password } : { email, password });
  }

  return (
    <main className={styles.page}>
      <a className={styles.skip} href="#auth-form">Skip to form</a>
      <Link to="/" className={styles.brand}><span><ChefHat size={22} /></span>UseFirst</Link>
      <section className={styles.card}>
        <div className={styles.intro}>
          <span className={styles.eyebrow}>A calmer kitchen starts here</span>
          <h1>{isRegister ? 'Make yourself at home.' : 'Welcome back.'}</h1>
          <p>{isRegister ? 'Keep track of what you have and make the most of every ingredient.' : 'Your pantry and next good meal are waiting.'}</p>
        </div>
        <form id="auth-form" tabIndex="-1" onSubmit={submit} noValidate>
          {isRegister && <label className={styles.field}>Your name<input autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} required minLength={2} maxLength={60} /></label>}
          <label className={styles.field}>Email address<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
          <label className={styles.field}>Password
            <span className={styles.password}>
              <input type={showPassword ? 'text' : 'password'} autoComplete={isRegister ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} required minLength={isRegister ? 8 : undefined} maxLength={72} />
              <button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
            </span>
            {isRegister && <small>At least 8 characters, including a letter and a number.</small>}
          </label>
          {error && <p className={styles.error} role="alert">{error}</p>}
          <button type="submit" className="button button-primary button-wide" disabled={mutation.isPending}>{mutation.isPending ? 'Please wait…' : isRegister ? 'Create account' : 'Log in'}</button>
          {!isRegister && import.meta.env.DEV && <button type="button" className={`button button-secondary ${styles.demo}`} onClick={() => { setEmail('demo@usefirst.test'); setPassword('Demo12345'); }}>Try the demo</button>}
        </form>
        <p className={styles.switch}>{isRegister ? 'Already have an account?' : 'New to UseFirst?'} <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Log in' : 'Create an account'}</Link></p>
      </section>
      <p className={styles.footnote}>Stock what you have. Cook what you love. Waste a little less.</p>
    </main>
  );
}
