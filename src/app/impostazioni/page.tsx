'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import PageContainer from '@/components/layout/PageContainer';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import type { Profile } from '@/lib/types';

export default function ImpostazioniPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const router = useRouter();

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (data) {
        setProfile(data);
        setDisplayName(data.display_name);
      }
    }
    load();
  }, []);

  async function saveProfile() {
    if (!profile) return;
    setSaving(true);
    const supabase = createClient();
    await supabase
      .from('profiles')
      .update({ display_name: displayName })
      .eq('id', profile.id);
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/login');
  }

  return (
    <PageContainer>
      <div className="py-4 space-y-4">
        {/* Profile */}
        <Card>
          <h3 className="font-semibold text-gray-700 mb-3">👤 Profilo</h3>
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">
                Nome visualizzato
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm"
              />
            </div>
            <div className="flex items-center gap-2">
              <Button onClick={saveProfile} disabled={saving} size="sm">
                {saving ? 'Salvataggio...' : saved ? '✓ Salvato!' : 'Salva'}
              </Button>
            </div>
          </div>
        </Card>

        {/* Telegram */}
        <Card>
          <h3 className="font-semibold text-gray-700 mb-3">🤖 Notifiche Telegram</h3>
          {profile?.telegram_chat_id ? (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-green-500" />
                <span className="text-sm text-green-600 font-medium">Collegato</span>
              </div>
              <p className="text-xs text-gray-400">
                Chat ID: {profile.telegram_chat_id}
              </p>
              <p className="text-xs text-gray-400">
                Riceverai notifiche per eventi del calendario e scadenze delle cose da fare.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-gray-300" />
                <span className="text-sm text-gray-400">Non collegato</span>
              </div>
              <div className="bg-amber-50 rounded-xl p-3 text-xs text-amber-800 space-y-2">
                <p className="font-medium">Come collegare Telegram:</p>
                <ol className="list-decimal list-inside space-y-1">
                  <li>Cerca il bot <strong>@FamilyHubNotifyBot</strong> su Telegram</li>
                  <li>Invia il comando <code className="bg-amber-100 px-1 rounded">/start</code></li>
                  <li>Il bot ti invierà il tuo Chat ID</li>
                  <li>
                    Torna qui e il collegamento sarà automatico
                  </li>
                </ol>
              </div>
              <p className="text-xs text-gray-400">
                Il nome del bot verrà configurato dopo il deploy.
                Controlla le variabili di ambiente nel progetto.
              </p>
            </div>
          )}
        </Card>

        {/* App info */}
        <Card>
          <h3 className="font-semibold text-gray-700 mb-3">ℹ️ Info App</h3>
          <div className="space-y-2 text-sm text-gray-500">
            <p>FamilyHub v1.0</p>
            <p>La tua app per la gestione familiare 🏡</p>
          </div>
        </Card>

        {/* Logout */}
        <Button variant="danger" onClick={handleLogout} className="w-full" size="lg">
          🚪 Esci
        </Button>
      </div>
    </PageContainer>
  );
}
