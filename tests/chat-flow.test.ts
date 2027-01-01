import { describe, expect, it } from 'vitest';
import {
  CHAT_FLOW,
  CHAT_START,
  buildChatLeadPayload,
  fillTemplate,
  isValidChatName,
  normalizeChatPhone,
} from '@/lib/chat/flow';
import { chatEnquirySchema } from '@/lib/validation/schemas';

describe('chat flow graph', () => {
  it('every link points to an existing node and every path can reach a confirm step', () => {
    const ids = new Set(Object.keys(CHAT_FLOW));
    expect(ids.has(CHAT_START)).toBe(true);
    for (const [id, node] of Object.entries(CHAT_FLOW)) {
      const nexts =
        node.type === 'choice' ? node.options.map((o) => o.next) : node.type === 'ask' ? [node.next] : node.type === 'confirm' ? [node.editNext] : [];
      for (const n of nexts) expect(ids.has(n), `${id} -> ${n}`).toBe(true);
    }
    // From each start option, some confirm node is reachable.
    const reachConfirm = (start: string): boolean => {
      const seen = new Set<string>();
      const stack = [start];
      while (stack.length) {
        const id = stack.pop()!;
        if (seen.has(id)) continue;
        seen.add(id);
        const node = CHAT_FLOW[id]!;
        if (node.type === 'confirm') return true;
        if (node.type === 'choice') stack.push(...node.options.map((o) => o.next));
        if (node.type === 'ask') stack.push(node.next);
      }
      return false;
    };
    const w1 = CHAT_FLOW[CHAT_START]!;
    if (w1.type !== 'choice') throw new Error('start must be a choice');
    for (const o of w1.options) expect(reachConfirm(o.next), o.label).toBe(true);
  });
});

describe('chat helpers', () => {
  it('fills templates and drops empty lines', () => {
    expect(fillTemplate('Hi $lead_name\n🏠 $bhk, $possession\n💰 $budget', { lead_name: 'Asha', bhk: '2 BHK' })).toBe('Hi Asha\n🏠 2 BHK');
  });

  it('normalises phone numbers', () => {
    expect(normalizeChatPhone('98200 12345')).toBe('+919820012345');
    expect(normalizeChatPhone('+91 98200-12345')).toBe('+919820012345');
    expect(normalizeChatPhone('09820012345')).toBe('+919820012345');
    expect(normalizeChatPhone('+971 50 123 4567')).toBe('+971501234567');
    expect(normalizeChatPhone('12345')).toBeNull();
    expect(normalizeChatPhone('1234567890')).toBeNull();
  });

  it('validates names', () => {
    expect(isValidChatName('Asha')).toBe(true);
    expect(isValidChatName('आशा')).toBe(true);
    expect(isValidChatName('1')).toBe(false);
  });

  it('builds a payload the server schema accepts', () => {
    const buyer = buildChatLeadPayload(
      { lead_type: 'Buyer', bhk: '2 BHK', budget: '₹1 Cr to ₹1.5 Cr', area: 'Majiwada', lead_name: 'Asha', phone: '+919820012345', timeline: 'Within 1 month' },
      'Hot',
    );
    expect(buyer).toMatchObject({ lead_type: 'buyer', budget_min: 10_000_000, budget_max: 15_000_000, preferred_locality: 'Majiwada', source: 'website_chat' });
    expect(String(buyer.message)).toContain('Website chat: Buyer (Hot)');
    expect(chatEnquirySchema.safeParse(buyer).success).toBe(true);

    const seller = buildChatLeadPayload({ lead_type: 'Seller', property_type: '2 BHK', area: 'Other area', lead_name: 'Ravi', phone: '+919820012345' });
    expect(seller.lead_type).toBe('seller');
    expect(seller.preferred_locality).toBeUndefined();
    expect(chatEnquirySchema.safeParse(seller).success).toBe(true);

    const tenant = buildChatLeadPayload({ lead_type: 'Tenant', lead_name: 'Sam', phone: '+919820012345' });
    expect(tenant.lead_type).toBe('requirement');
    expect(chatEnquirySchema.safeParse(tenant).success).toBe(true);
  });
});
