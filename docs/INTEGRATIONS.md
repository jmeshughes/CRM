# Integrations (none built)

| Integration | Phase | Notes |
|---|---|---|
| Resend | 1 (auth and invitation SMTP), 4 | Verify sending domain with SPF, DKIM, DMARC |
| Turnstile | 3 | Public forms |
| BCC email capture | 4 | Unguessable address per organisation; treat content as untrusted |
| Microsoft Graph | 4 | Check publisher verification and admin consent |
| Gmail | 4 | `gmail.send` needs verification; reading needs a yearly CASA assessment |
| Stripe Billing, Connect | 6 | Signature checks, idempotent webhooks |
| E-signature | 7 | Keep provider audit evidence |

OAuth tokens are encrypted, server-only and never readable through the Data API.
