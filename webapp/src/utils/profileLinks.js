export const profileLinkPresets = [
  { label: 'Google Scholar', icon: 'scholar' },
  { label: 'LinkedIn', icon: 'linkedin' },
  { label: 'Personal website', icon: 'website' },
  { label: 'ORCID', icon: 'orcid' },
  { label: 'DBLP', icon: 'dblp' },
  { label: 'Email', icon: 'email' }
];

export function profileLinkIcon(link) {
  const label = link.label.trim().toLowerCase();
  const preset = profileLinkPresets.find(item => item.label.toLowerCase() === label);
  if (preset) return preset.icon;
  if (['website', 'homepage', 'personal homepage'].includes(label)) return 'website';

  let url;
  try {
    url = new URL(link.url);
  } catch {
    return 'link';
  }
  if (url.protocol === 'mailto:') return 'email';
  const host = url.hostname;
  if (/^scholar\.google\.(?:com|[a-z]{2}|(?:co|com)\.[a-z]{2})$/.test(host)) return 'scholar';
  if (/(^|\.)linkedin\.com$/.test(host)) return 'linkedin';
  if (/(^|\.)orcid\.org$/.test(host)) return 'orcid';
  if (/(^|\.)dblp\.org$/.test(host)) return 'dblp';
  return 'link';
}

export function memberProfileUrl(id) {
  return '/people/' + encodeURIComponent(id);
}
