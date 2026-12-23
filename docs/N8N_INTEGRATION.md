# n8n Automation Integration Guide

The platform exposes an optional, server-side webhook dispatcher at `src/lib/integrations/n8n.ts`. It safely skips when `N8N_WEBHOOK_URL` is absent and never exposes webhook credentials to browser code.

## Emitted Events
- `lead.created` — Fired after a buyer, seller, NRI, requirement, or general enquiry is saved in Supabase.
- `site_visit.requested` — Fired after a site visit request is saved.
- `lead.status_changed` — Fired when staff updates a lead's status in `/admin/leads/`.
- `property.published` — Fired when a property is created or updated with `publication_status = 'published'`.

## Security
- Every POST includes `X-Webhook-Event` and (when configured) `X-Webhook-Secret`.
- Validate `X-Webhook-Secret` in your n8n Webhook node before processing downstream CRM/email/WhatsApp actions.
- Only minimal non-sensitive metadata is sent by default; fetch full lead records securely inside n8n using Supabase credentials if required.
