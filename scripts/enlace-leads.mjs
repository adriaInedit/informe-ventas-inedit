// Folder of the leads report on GitHub Pages. The report has no login: anyone with the link can open it,
// so the folder name is long and random-looking instead of a guessable /leads/.
// It is derived from the secret LEADS_ENLACE if it exists, otherwise from SF_CLIENT_SECRET, so it stays
// the same from one update to the next and never appears in the (public) repository or logs.
// To change the link (for example if it has been shared with the wrong people), create or change the
// secret LEADS_ENLACE with any long text and run the Action: the old link stops working.
import crypto from 'node:crypto';

export function rutaLeads(){
  const key = process.env.LEADS_ENLACE || process.env.SF_CLIENT_SECRET;
  if (!key) return null;
  return 'leads-' + crypto.createHmac('sha256', key).update('informe-leads-inedit').digest('hex').slice(0, 24);
}
