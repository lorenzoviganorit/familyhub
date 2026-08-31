import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { db: { schema: 'familyhub' } }
  );
}

interface TelegramUpdate {
  message?: {
    chat: {
      id: number;
    };
    text?: string;
    from?: {
      first_name?: string;
      username?: string;
    };
  };
}

export async function POST(request: Request) {
  try {
    const update: TelegramUpdate = await request.json();

    if (!update.message?.text) {
      return NextResponse.json({ ok: true });
    }

    const chatId = update.message.chat.id;
    const text = update.message.text;
    const userName = update.message.from?.first_name || 'utente';

    if (text === '/start') {
      // Try to link this chat_id to a profile
      // The user needs to have their email linked somehow
      // For now, we send the chat_id and instructions
      const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN!;
      const TELEGRAM_API = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}`;

      await fetch(`${TELEGRAM_API}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text:
            `Ciao ${userName}! 👋\n\n` +
            `Benvenuto in FamilyHub! 🏡\n\n` +
            `Il tuo Chat ID è: <code>${chatId}</code>\n\n` +
            `Per collegare le notifiche, invia il tuo indirizzo email con:\n` +
            `<code>/email tuaemail@esempio.com</code>`,
          parse_mode: 'HTML',
        }),
      });

      return NextResponse.json({ ok: true });
    }

    if (text.startsWith('/email ')) {
      const email = text.replace('/email ', '').trim().toLowerCase();
      const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN!;
      const TELEGRAM_API = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}`;

      // Find user by email in auth.users and update their profile
      const supabase = getSupabase();
      const { data: users } = await supabase.auth.admin.listUsers();
      const user = users?.users?.find(
        (u) => u.email?.toLowerCase() === email
      );

      if (user) {
        await supabase
          .from('profiles')
          .update({ telegram_chat_id: chatId })
          .eq('id', user.id);

        await fetch(`${TELEGRAM_API}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: chatId,
            text:
              `✅ Collegamento riuscito!\n\n` +
              `Riceverai le notifiche per:\n` +
              `📅 Eventi del calendario\n` +
              `⚠️ Scadenze delle cose da fare\n\n` +
              `Buona organizzazione! 🎉`,
            parse_mode: 'HTML',
          }),
        });
      } else {
        await fetch(`${TELEGRAM_API}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: chatId,
            text:
              `❌ Email non trovata.\n\n` +
              `Assicurati di usare la stessa email con cui ti sei registrato su FamilyHub.`,
            parse_mode: 'HTML',
          }),
        });
      }

      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Telegram webhook error:', error);
    return NextResponse.json({ ok: true }); // Always return 200 to Telegram
  }
}
