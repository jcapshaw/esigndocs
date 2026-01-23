import React, { useState } from 'react';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../services/firebase';
import { Button } from './Button';

const AuthForm: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      if (isSignUp) {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
      <div className="w-full max-w-[440px] animate-scale-in">
        <div className="text-center mb-10">
          <div className="bg-indigo-600 w-16 h-16 rounded-2xl shadow-xl shadow-indigo-200 mx-auto flex items-center justify-center mb-6">
            <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
            </svg>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">DocuSignify <span className="text-indigo-600">AI</span></h1>
          <p className="text-slate-500 mt-2 font-medium">{isSignUp ? 'Create your professional account' : 'Welcome back, sign in to continue'}</p>
        </div>

        <div className="card-premium animate-slide-up">
          <form className="space-y-5" onSubmit={handleSubmit}>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">Email Address</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium text-slate-800 placeholder-slate-400"
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">Password</label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium text-slate-800 placeholder-slate-400"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            {error && (
              <div className="bg-red-50 text-red-600 p-4 rounded-xl text-xs font-bold border border-red-100 animate-fade-in">
                {error}
              </div>
            )}

            <Button type="submit" variant="primary" className="w-full py-4 text-sm font-bold shadow-indigo-200">
              {isSignUp ? 'Create Account' : 'Sign In Now'}
            </Button>

            <div className="pt-2">
              <button
                type="button"
                className="w-full text-center text-sm font-semibold text-slate-500 hover:text-indigo-600 transition-colors"
                onClick={() => setIsSignUp(!isSignUp)}
              >
                {isSignUp ? (
                  <>Already have an account? <span className="text-indigo-600">Sign In</span></>
                ) : (
                  <>Don't have an account? <span className="text-indigo-600">Sign Up</span></>
                )}
              </button>
            </div>
          </form>
        </div>
        <p className="text-center mt-12 text-slate-400 text-xs font-medium tracking-wide">
          &copy; 2026 DocuSignify AI. All Rights Reserved.
        </p>
      </div>
    </div>
  );
};

export default AuthForm;