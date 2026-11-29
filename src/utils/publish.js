import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';

/** Slim form for public share (drop heavy data URLs) */
export function slimFormForPublish(form) {
  const clone = JSON.parse(JSON.stringify(form));
  if (clone.logo && String(clone.logo).startsWith('data:')) {
    clone.logo = '/logo.jpg';
  }
  clone.sections = (clone.sections || []).map((sec) => ({
    ...sec,
    questions: (sec.questions || []).map((q) => {
      if (q.type === 'image' && q.imageUrl?.startsWith?.('data:')) {
        const { imageUrl, ...rest } = q;
        return { ...rest, imageUrl: '', note: 'Image omitted in share link' };
      }
      return q;
    }),
  }));
  // bump version for audit trail
  clone.version = (clone.version || 1);
  clone.publishedAt = new Date().toISOString();
  return clone;
}

export function encodePublishedForm(form) {
  const slim = slimFormForPublish(form);
  return compressToEncodedURIComponent(JSON.stringify(slim));
}

export function decodePublishedForm(token) {
  if (!token) return null;
  try {
    const json = decompressFromEncodedURIComponent(token);
    if (!json) return null;
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export function buildPublishUrl(form) {
  const token = encodePublishedForm(form);
  return `${window.location.origin}/go/${form.id}?d=${token}`;
}

export function buildPartnerPublishUrl(form, partnerId, partnerName = '') {
  const base = buildPublishUrl(form);
  const params = new URLSearchParams();
  // d already in URL; append partner via hash to avoid breaking long query — use &
  const url = new URL(base);
  if (partnerId) url.searchParams.set('partner', partnerId);
  if (partnerName) url.searchParams.set('partnerName', partnerName);
  return url.toString();
}
