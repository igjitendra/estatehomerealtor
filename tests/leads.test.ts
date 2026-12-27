import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  addDaysIso,
  buildLeadAlertText,
  followUpState,
  leadGreetingMessage,
  leadSourceLabel,
  parseLeadView,
  telHref,
  todayInIndia,
  waMeHref,
} from '@/lib/leads';
import { buildManualLeadRow, manualLeadSchema } from '@/lib/validation/schemas';
import { sendNewLeadAlerts, sendTelegramMessage } from '@/lib/integrations/lead-alerts';

describe('lead helpers', () => {
  it('computes India date and day offsets', () => {
    // 20:00 UTC on 31 Dec is already 1 Jan in India
    expect(todayInIndia(new Date('2026-12-31T20:00:00Z'))).toBe('2027-01-01');
    expect(addDaysIso('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDaysIso('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('classifies follow-up state and ignores closed leads', () => {
    expect(followUpState('2026-12-20', 'contacted', '2026-12-27')).toBe('overdue');
    expect(followUpState('2026-12-27', 'new', '2026-12-27')).toBe('today');
    expect(followUpState('2026-12-30', 'qualified', '2026-12-27')).toBe('upcoming');
    expect(followUpState('2026-12-20', 'closed_won', '2026-12-27')).toBe('none');
    expect(followUpState(null, 'new', '2026-12-27')).toBe('none');
  });

  it('builds tel and WhatsApp links', () => {
    expect(telHref('+91 98200 00000')).toBe('tel:+919820000000');
    expect(telHref('12')).toBeNull();
    expect(waMeHref('98200 00000')).toBe('https://wa.me/919820000000');
    expect(waMeHref('+44 7700 900123', 'Hi there')).toBe('https://wa.me/447700900123?text=Hi%20there');
    expect(waMeHref('123')).toBeNull();
  });

  it('labels sources and parses views safely', () => {
    expect(leadSourceLabel('walk_in')).toBe('Walk-in (office)');
    expect(leadSourceLabel(null)).toBe('Website');
    expect(leadSourceLabel('some_new_portal')).toBe('some new portal');
    expect(parseLeadView('overdue')).toBe('overdue');
    expect(parseLeadView('drop table')).toBe('all');
  });

  it('greets with the first name and locality', () => {
    const msg = leadGreetingMessage({ leadName: 'Rahul Sharma', ownerName: 'Vikash Kushwaha', siteName: 'Estate Home Realtor', locality: 'Thane' });
    expect(msg).toContain('Namaste Rahul,');
    expect(msg).toContain('for Thane');
  });

  it('formats the alert text with only present fields', () => {
    const text = buildLeadAlertText(
      {
        id: 'abc',
        full_name: 'Priya Patil',
        phone: '+91 98200 00000',
        lead_type: 'buyer',
        preferred_locality: 'Mulund',
        bhk: '2 BHK',
        budget_min: 9000000,
        budget_max: 12500000,
        message: 'Looking near station',
        source: 'website',
      },
      'https://estatehomerealtor.com/admin/leads/',
    );
    expect(text).toContain('New Buyer Enquiry');
    expect(text).toContain('Priya Patil');
    expect(text).toContain('📍 Mulund');
    expect(text).toContain('₹90 Lakh – ₹1.25 Cr');
    expect(text).toContain('https://estatehomerealtor.com/admin/leads/');
    expect(text).not.toContain('✉️');
    expect(text).not.toContain('📅');
  });
});

describe('manual lead schema', () => {
  it('accepts a minimal walk-in lead and converts Lakh budgets to rupees', () => {
    const parsed = manualLeadSchema.parse({
      full_name: 'Amit Joshi',
      phone: '9820000000',
      lead_type: 'buyer',
      source: 'walk_in',
      budget_min_lakh: '80',
      budget_max_lakh: '95.5',
      follow_up_date: '',
    });
    const row = buildManualLeadRow(parsed, 'user-1', '2026-12-27T10:00:00.000Z');
    expect(row.budget_min).toBe(8000000);
    expect(row.budget_max).toBe(9550000);
    expect(row.follow_up_date).toBeNull();
    expect(row.assigned_to).toBe('user-1');
    expect(row.consent_status).toBe(true);
    expect(row.lead_status).toBe('new');
  });

  it('rejects min budget above max and unknown lead types', () => {
    expect(
      manualLeadSchema.safeParse({ full_name: 'A B', phone: '9820000000', lead_type: 'buyer', budget_min_lakh: 100, budget_max_lakh: 50 }).success,
    ).toBe(false);
    expect(manualLeadSchema.safeParse({ full_name: 'A B', phone: '9820000000', lead_type: 'tenant' }).success).toBe(false);
  });
});

describe('lead alerts', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('skips silently when nothing is configured', async () => {
    vi.stubEnv('TELEGRAM_BOT_TOKEN', '');
    vi.stubEnv('TELEGRAM_CHAT_ID', '');
    vi.stubEnv('WHATSAPP_CLOUD_TOKEN', '');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const results = await sendNewLeadAlerts({ id: '1', full_name: 'X Y', phone: '9820000000', lead_type: 'general' }, 'https://x/admin/leads/');
    expect(results.every((r) => r.skipped)).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sends to every Telegram chat id', async () => {
    vi.stubEnv('TELEGRAM_BOT_TOKEN', 'TEST_TOKEN');
    vi.stubEnv('TELEGRAM_CHAT_ID', '111, 222');
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const res = await sendTelegramMessage('hello');
    expect(res.sent).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.telegram.org/botTEST_TOKEN/sendMessage');
    expect(JSON.parse(String(init.body))).toMatchObject({ chat_id: '111', text: 'hello' });
  });

  it('reports failure without throwing', async () => {
    vi.stubEnv('TELEGRAM_BOT_TOKEN', 'T');
    vi.stubEnv('TELEGRAM_CHAT_ID', '1');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('no', { status: 401 })));
    const res = await sendTelegramMessage('x');
    expect(res.sent).toBe(false);
    expect(res.error).toBeTruthy();
  });
});
