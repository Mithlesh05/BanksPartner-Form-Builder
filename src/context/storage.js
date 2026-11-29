import { defaultSettings } from '../data/templates';

export const STORAGE_KEY = 'partner-forms-v2';
export const PUBLISH_KEY = 'partner-forms-published';

export function normalizeForm(form) {
  if (!form) return form;
  const defaults = defaultSettings();
  return {
    ...form,
    version: form.version || 1,
    logo: !form.logo || form.logo === '/logo.svg' ? '/logo.jpg' : form.logo,
    sections: Array.isArray(form.sections) ? form.sections : [],
    settings: {
      ...defaults,
      ...(form.settings || {}),
      delivery: {
        ...defaults.delivery,
        ...(form.settings?.delivery || {}),
      },
      theme: {
        ...defaults.theme,
        ...(form.settings?.theme || {}),
      },
    },
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('partner-forms-v1');
    if (!raw) {
      return {
        forms: [],
        responses: {},
        profile: { name: 'Admin', email: 'admin@partnerforms.com' },
      };
    }
    const parsed = JSON.parse(raw);
    return {
      forms: Array.isArray(parsed.forms) ? parsed.forms.map(normalizeForm) : [],
      responses:
        parsed.responses && typeof parsed.responses === 'object' ? parsed.responses : {},
      profile: parsed.profile || { name: 'Admin', email: 'admin@partnerforms.com' },
    };
  } catch {
    return {
      forms: [],
      responses: {},
      profile: { name: 'Admin', email: 'admin@partnerforms.com' },
    };
  }
}

export function loadPublished() {
  try {
    return JSON.parse(localStorage.getItem(PUBLISH_KEY) || '{}');
  } catch {
    return {};
  }
}

export function persistState(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return { ok: true };
  } catch {
    try {
      const slim = JSON.parse(JSON.stringify(data));
      Object.values(slim.responses || {}).forEach((list) => {
        (list || []).forEach((r) => {
          Object.keys(r.answers || {}).forEach((k) => {
            const a = r.answers[k];
            if (a && typeof a === 'object' && a.url?.startsWith?.('data:')) {
              r.answers[k] = { name: a.name, size: a.size, type: a.type, url: '' };
            }
          });
        });
      });
      (slim.forms || []).forEach((f) => {
        if (f.logo?.startsWith?.('data:')) f.logo = '/logo.jpg';
      });
      localStorage.setItem(STORAGE_KEY, JSON.stringify(slim));
      return { ok: true, trimmed: true };
    } catch (err) {
      return { ok: false, error: err?.message || 'Storage full' };
    }
  }
}

export function persistPublished(map) {
  try {
    localStorage.setItem(PUBLISH_KEY, JSON.stringify(map));
  } catch {
    /* ignore */
  }
}
