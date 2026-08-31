import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { sendTelegramMessage } from '@/lib/telegram';

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { db: { schema: 'familyhub' } }
  );
}

export async function GET(request: Request) {
  // Verify cron secret
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const now = new Date();
    const supabase = getSupabase();

    // 1. Check for calendar events needing reminders
    await processCalendarReminders(supabase, now);

    // 2. Check for todo deadlines
    await processTodoDeadlines(supabase, now);

    // 3. Send pending notifications
    const sentCount = await sendPendingNotifications(supabase, now);

    return NextResponse.json({
      ok: true,
      sent: sentCount,
      timestamp: now.toISOString(),
    });
  } catch (error) {
    console.error('Cron notification error:', error);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}

async function processCalendarReminders(supabase: ReturnType<typeof getSupabase>, now: Date) {
  const tomorrow = new Date(now);
  tomorrow.setHours(tomorrow.getHours() + 24);

  const { data: events } = await supabase
    .from('calendar_events')
    .select('*')
    .gte('start_date', now.toISOString().split('T')[0])
    .lte('start_date', tomorrow.toISOString().split('T')[0])
    .gt('reminder_minutes', 0);

  if (!events?.length) return;

  for (const event of events) {
    const eventDateTime = new Date(
      `${event.start_date}T${event.start_time || '00:00:00'}`
    );
    const reminderTime = new Date(
      eventDateTime.getTime() - event.reminder_minutes * 60 * 1000
    );

    const fiveMinutesFromNow = new Date(now.getTime() + 5 * 60 * 1000);
    if (reminderTime >= now && reminderTime <= fiveMinutesFromNow) {
      const { data: existing } = await supabase
        .from('notification_queue')
        .select('id')
        .eq('reference_id', event.id)
        .eq('type', 'calendar_reminder')
        .eq('sent', false)
        .single();

      if (!existing) {
        const timeStr = event.start_time
          ? ` alle ${event.start_time.slice(0, 5)}`
          : '';
        const message =
          `📅 <b>Promemoria</b>\n\n` +
          `${event.title}${timeStr}\n` +
          `📆 ${new Date(event.start_date).toLocaleDateString('it-IT', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
          })}` +
          (event.description ? `\n📝 ${event.description}` : '');

        await supabase.from('notification_queue').insert({
          type: 'calendar_reminder',
          reference_id: event.id,
          message,
          scheduled_at: reminderTime.toISOString(),
        });
      }
    }
  }
}

async function processTodoDeadlines(supabase: ReturnType<typeof getSupabase>, now: Date) {
  const tomorrow = new Date(now);
  tomorrow.setHours(tomorrow.getHours() + 24);

  const { data: todos } = await supabase
    .from('todos')
    .select('*, category:todo_categories(*)')
    .eq('completed', false)
    .gte('deadline', now.toISOString())
    .lte('deadline', tomorrow.toISOString());

  if (!todos?.length) return;

  for (const todo of todos) {
    const todayStr = now.toISOString().split('T')[0];
    const { data: existing } = await supabase
      .from('notification_queue')
      .select('id')
      .eq('reference_id', todo.id)
      .eq('type', 'todo_deadline')
      .gte('created_at', `${todayStr}T00:00:00`)
      .single();

    if (!existing) {
      const deadlineDate = new Date(todo.deadline);
      const categoryIcon = todo.category?.icon || '📌';
      const message =
        `⚠️ <b>Scadenza</b>\n\n` +
        `${categoryIcon} ${todo.title}\n` +
        `📆 Scade ${deadlineDate.toLocaleDateString('it-IT', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
        })}` +
        (todo.description ? `\n📝 ${todo.description}` : '');

      await supabase.from('notification_queue').insert({
        type: 'todo_deadline',
        reference_id: todo.id,
        message,
        scheduled_at: now.toISOString(),
      });
    }
  }
}

async function sendPendingNotifications(supabase: ReturnType<typeof getSupabase>, now: Date): Promise<number> {
  const { data: pending } = await supabase
    .from('notification_queue')
    .select('*')
    .eq('sent', false)
    .lte('scheduled_at', now.toISOString())
    .order('scheduled_at')
    .limit(50);

  if (!pending?.length) return 0;

  const { data: profiles } = await supabase
    .from('profiles')
    .select('telegram_chat_id')
    .not('telegram_chat_id', 'is', null);

  const chatIds = profiles
    ?.map((p) => p.telegram_chat_id)
    .filter((id): id is number => id !== null) || [];

  if (chatIds.length === 0) return 0;

  let sentCount = 0;

  for (const notification of pending) {
    try {
      for (const chatId of chatIds) {
        await sendTelegramMessage(chatId, notification.message);
      }

      await supabase
        .from('notification_queue')
        .update({ sent: true, sent_at: now.toISOString() })
        .eq('id', notification.id);

      sentCount++;
    } catch (error) {
      console.error(`Failed to send notification ${notification.id}:`, error);
    }
  }

  return sentCount;
}
