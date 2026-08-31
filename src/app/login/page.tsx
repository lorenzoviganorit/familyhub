'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import Button from '@/components/ui/Button';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      setError(error.message);
    } else {
      setSent(true);
    }
    setLoading(false);
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-orange-50">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <span className="text-6xl">🏡</span>
          <h1 className="text-3xl font-bold text-gray-800 mt-4">FamilyHub</h1>
          <p className="text-gray-500 mt-2">La nostra app di famiglia</p>
        </div>

        {sent ? (
          /* Success message */
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 text-center">
            <span className="text-5xl">📧</span>
            <h2 className="text-lg font-semibold text-gray-800 mt-4">
              Controlla la tua email!
            </h2>
            <p className="text-sm text-gray-500 mt-2">
              Abbiamo inviato un link magico a{' '}
              <strong className="text-gray-700">{email}</strong>
            </p>
            <p className="text-sm text-gray-400 mt-4">
              Clicca il link nell&apos;email per accedere
            </p>
            <button
              onClick={() => setSent(false)}
              className="text-indigo-500 text-sm font-medium mt-4 hover:underline"
            >
              Usa un&apos;altra email
            </button>
          </div>
        ) : (
          /* Login form */
          <form
            onSubmit={handleLogin}
            className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6"
          >
            <label
              htmlFor="email"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              La tua email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nome@esempio.com"
              required
              className="w-full px-4 py-3 rounded-xl border border-gray-200 text-gray-800 placeholder-gray-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all"
            />

            {error && (
              <p className="text-red-500 text-sm mt-2">{error}</p>
            )}

            <Button
              type="submit"
              disabled={loading}
              className="w-full mt-4"
              size="lg"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                  Invio in corso...
                </span>
              ) : (
                '✨ Accedi con Magic Link'
              )}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
