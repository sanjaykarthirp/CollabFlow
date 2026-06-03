import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Mail, Lock, LogIn, ArrowRight } from 'lucide-react';

const Login = () => {
  const navigate = useNavigate();
  const { login, error: authError, loading } = useAuth();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErr('');
    if (!email || !password) {
      setErr('Please enter both email and password');
      return;
    }

    try {
      await login(email, password);
      navigate('/');
    } catch (error) {
      setErr(error.message);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Decorative Gradient Background Highlights */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-brand-600/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full bg-indigo-500/10 blur-[120px] pointer-events-none" />

      {/* Main card */}
      <div className="w-full max-w-md bg-slate-900/60 border border-slate-800 backdrop-blur-md rounded-2xl p-8 shadow-2xl relative z-10">
        {/* Brand */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-brand-600 to-indigo-400 flex items-center justify-center font-extrabold text-white text-xl shadow-lg shadow-brand-500/25 mb-3">
            C
          </div>
          <h2 className="text-xl font-bold text-white tracking-tight">Welcome to CollabFlow</h2>
          <p className="text-xs text-slate-400 mt-1">Manage projects, collaborate with teams, and deliver work efficiently.</p>
        </div>

        {/* Errors */}
        {(err || authError) && (
          <div className="mb-5 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold leading-relaxed">
            {err || authError}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-slate-400 block mb-1">Email Address</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">
                <Mail size={16} />
              </span>
              <input
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-3 py-2.5 bg-slate-950/70 border border-slate-800 text-slate-200 rounded-lg text-xs focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500/20 transition-all placeholder:text-slate-600"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-slate-400">Password</label>
              <a href="#" className="text-[10px] font-bold text-brand-400 hover:underline">
                Forgot password?
              </a>
            </div>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">
                <Lock size={16} />
              </span>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-3 py-2.5 bg-slate-950/70 border border-slate-800 text-slate-200 rounded-lg text-xs focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500/20 transition-all placeholder:text-slate-600"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-bold shadow-lg shadow-brand-500/10 flex items-center justify-center gap-2 transition-all mt-6 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <LogIn size={14} />
                Sign In
              </>
            )}
          </button>
        </form>

        {/* Register Redirect */}
        <div className="mt-8 pt-6 border-t border-slate-850 text-center">
          <p className="text-xs text-slate-400">
            Don't have an enterprise account?{' '}
            <Link to="/register" className="font-bold text-brand-400 hover:underline inline-flex items-center gap-0.5">
              Create account
              <ArrowRight size={10} />
            </Link>
          </p>
        </div>

        {/* Demo Quick Logins */}
        <div className="mt-6 p-4 rounded-xl border border-slate-850 bg-slate-900/30 text-center">
          <span className="text-[10px] uppercase font-extrabold tracking-wider text-slate-500 block mb-2">Demo Credentials</span>
          <div className="flex flex-col gap-1.5 text-[11px] text-slate-400">
            <div>
              <span className="font-bold text-brand-400">Super Admin:</span> admin@collabflow.com (pw: 123456)
            </div>
            <div>
              <span className="font-bold text-brand-400">PM:</span> pm@collabflow.com (pw: 123456)
            </div>
            <div>
              <span className="font-bold text-brand-400">Team Member:</span> dev@collabflow.com (pw: 123456)
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
