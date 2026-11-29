import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  createBlankForm,
  finalizeTemplate,
  FORM_TEMPLATES,
  getAllQuestions,
} from '../data/templates';
import { generateId, generateSubmissionId } from '../utils/id';
import {
  computeLeadInsight,
  findDuplicateMobile,
  getFormAvailability,
  stripHiddenAnswers,
} from '../utils/formRules';
import { getDeliveryActions } from '../utils/delivery';
import { slimFormForPublish } from '../utils/publish';
import { createWorkbookBuffer, downloadResponsesExcel, suggestedExcelName } from '../utils/export';
import {
  canLinkExcelFile,
  loadExcelMeta,
  pickAndLinkExcel,
  syncLinkedExcel,
  unlinkExcel,
} from '../utils/excelLink';
import {
  loadPublished,
  loadState,
  normalizeForm,
  persistPublished,
  persistState,
  STORAGE_KEY,
} from './storage';

const FormContext = createContext(null);

export function FormProvider({ children }) {
  const boot = useRef(loadState()).current;
  const [forms, setForms] = useState(boot.forms);
  const [responses, setResponses] = useState(boot.responses);
  const [profile, setProfile] = useState(boot.profile);
  const [publishedMap, setPublishedMap] = useState(() => loadPublished());
  const [excelLinks, setExcelLinks] = useState(() => loadExcelMeta());
  const [saveStatus, setSaveStatus] = useState('saved');
  const [toast, setToast] = useState(null);

  // Single source of truth for disk writes — never persist stale React closures
  const stateRef = useRef({ forms, responses, profile });
  const saveTimer = useRef(null);

  const syncRef = useCallback((next) => {
    stateRef.current = next;
  }, []);

  const writeDisk = useCallback((snapshot) => {
    const data = snapshot || stateRef.current;
    const result = persistState(data);
    setSaveStatus(result.ok ? 'saved' : 'error');
    return result;
  }, []);

  const commit = useCallback(
    (partial) => {
      const next = {
        forms: partial.forms ?? stateRef.current.forms,
        responses: partial.responses ?? stateRef.current.responses,
        profile: partial.profile ?? stateRef.current.profile,
      };
      syncRef(next);
      if (partial.forms !== undefined) setForms(partial.forms);
      if (partial.responses !== undefined) setResponses(partial.responses);
      if (partial.profile !== undefined) setProfile(partial.profile);
      return writeDisk(next);
    },
    [syncRef, writeDisk]
  );

  // Keep ref in sync when React state changes from other paths
  useEffect(() => {
    syncRef({ forms, responses, profile });
  }, [forms, responses, profile, syncRef]);

  // Debounced status-only autosave — ALWAYS reads stateRef, never stale closures
  useEffect(() => {
    setSaveStatus('saving');
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      const result = writeDisk(stateRef.current);
      if (result.trimmed) {
        setToast('Saved (large files compressed due to storage limits)');
      }
    }, 200);
    return () => {
      if (saveTimer.current) {
        clearTimeout(saveTimer.current);
        saveTimer.current = null;
      }
      persistState(stateRef.current);
    };
  }, [forms, responses, profile, writeDisk]);

  useEffect(() => {
    const flush = () => persistState(stateRef.current);
    window.addEventListener('beforeunload', flush);
    window.addEventListener('pagehide', flush);
    return () => {
      window.removeEventListener('beforeunload', flush);
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, []);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== STORAGE_KEY || !e.newValue) return;
      try {
        const parsed = JSON.parse(e.newValue);
        const next = {
          forms: Array.isArray(parsed.forms) ? parsed.forms.map(normalizeForm) : [],
          responses: parsed.responses || {},
          profile: parsed.profile || stateRef.current.profile,
        };
        syncRef(next);
        setForms(next.forms);
        setResponses(next.responses);
        setProfile(next.profile);
      } catch {
        /* ignore */
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [syncRef]);

  const showToast = useCallback((message) => {
    setToast(message);
    window.clearTimeout(showToast._t);
    showToast._t = window.setTimeout(() => setToast(null), 2800);
  }, []);

  const saveFormNow = useCallback(
    (formId) => {
      const result = writeDisk(stateRef.current);
      if (!result.ok) {
        showToast('Could not save — browser storage is full');
        return false;
      }
      if (formId) {
        const form = stateRef.current.forms.find((f) => f.id === formId);
        if (form) {
          const slim = slimFormForPublish(form);
          setPublishedMap((prev) => {
            const next = { ...prev, [formId]: slim };
            persistPublished(next);
            return next;
          });
        }
      }
      showToast('Form saved successfully');
      return true;
    },
    [writeDisk, showToast]
  );

  const createFormFromTemplate = useCallback((templateId) => {
    const template = FORM_TEMPLATES.find((t) => t.id === templateId) || FORM_TEMPLATES[0];
    let form = normalizeForm(finalizeTemplate(template.create(), template.id));
    form.version = 1;
    const nextForms = [form, ...stateRef.current.forms];
    commit({ forms: nextForms });
    return form;
  }, [commit]);

  const createBlank = useCallback(() => {
    const form = normalizeForm(createBlankForm());
    form.version = 1;
    const nextForms = [form, ...stateRef.current.forms];
    commit({ forms: nextForms });
    return form;
  }, [commit]);

  const getForm = useCallback(
    (id) => {
      const found = forms.find((f) => f.id === id);
      return found ? normalizeForm(found) : undefined;
    },
    [forms]
  );

  const resolveForm = useCallback(
    (id) => {
      const local = forms.find((f) => f.id === id);
      if (local) return normalizeForm(local);
      if (publishedMap[id]) return normalizeForm(publishedMap[id]);
      return null;
    },
    [forms, publishedMap]
  );

  const updateForm = useCallback(
    (id, updater) => {
      const nextForms = stateRef.current.forms.map((f) => {
        if (f.id !== id) return f;
        const draft = typeof updater === 'function' ? updater(f) : { ...f, ...updater };
        const structural =
          JSON.stringify(f.sections) !== JSON.stringify(draft.sections) ||
          f.title !== draft.title ||
          f.description !== draft.description;
        return normalizeForm({
          ...draft,
          updatedAt: new Date().toISOString(),
          version: structural ? (f.version || 1) + 1 : f.version || 1,
        });
      });
      // Update React state immediately for UI; disk write via commit
      syncRef({ ...stateRef.current, forms: nextForms });
      setForms(nextForms);
    },
    [syncRef]
  );

  const deleteForm = useCallback(
    (id) => {
      const nextForms = stateRef.current.forms.filter((f) => f.id !== id);
      const nextResponses = { ...stateRef.current.responses };
      delete nextResponses[id];
      commit({ forms: nextForms, responses: nextResponses });
      setPublishedMap((prev) => {
        const next = { ...prev };
        delete next[id];
        persistPublished(next);
        return next;
      });
    },
    [commit]
  );

  const duplicateForm = useCallback(
    (id) => {
      const form = stateRef.current.forms.find((f) => f.id === id);
      if (!form) return null;
      const copy = normalizeForm({
        ...JSON.parse(JSON.stringify(form)),
        id: generateId('form'),
        title: `${form.title} (Copy)`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        version: 1,
      });
      commit({ forms: [copy, ...stateRef.current.forms] });
      return copy;
    },
    [commit]
  );

  const publishForm = useCallback((id) => {
    const form = stateRef.current.forms.find((f) => f.id === id);
    if (!form) return null;
    writeDisk(stateRef.current);
    const slim = slimFormForPublish(form);
    setPublishedMap((prev) => {
      const next = { ...prev, [id]: slim };
      persistPublished(next);
      return next;
    });
    return slim;
  }, [writeDisk]);

  const importFormJson = useCallback(
    (json) => {
      const data = typeof json === 'string' ? JSON.parse(json) : json;
      const form = normalizeForm({
        ...data,
        id: generateId('form'),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        version: data.version || 1,
      });
      commit({ forms: [form, ...stateRef.current.forms] });
      return form;
    },
    [commit]
  );

  const getResponses = useCallback(
    (formId) => responses[formId] || [],
    [responses]
  );

  const getAllResponsesFlat = useCallback(
    () =>
      Object.entries(responses).flatMap(([formId, list]) =>
        (list || []).map((r) => ({ ...r, formId }))
      ),
    [responses]
  );

  const submitResponse = useCallback((formId, answers, meta = {}) => {
    try {
      const fromState =
        stateRef.current.forms.find((f) => f.id === formId) ||
        publishedMap[formId] ||
        null;
      const form = normalizeForm(fromState || meta.formSnapshot || meta.formSnapshot);
      if (!form?.id) return { error: 'Form not found.' };

      const targetId = form.id;
      const existing = stateRef.current.responses[targetId] || [];
      const forceSubmit = Boolean(meta.force || meta.force);

      const availability = getFormAvailability(form, existing.length);
      if (!availability.ok) return { error: availability.reason };

      if (form.settings?.restrictAccess && form.settings?.accessCode) {
        if ((meta.accessCode || meta.accessCode) !== form.settings.accessCode) {
          return { error: 'Invalid access code.' };
        }
      }

      if (form.settings?.allowMultipleResponses === false) {
        const key = `pf-submitted-${targetId}`;
        if (localStorage.getItem(key) && !forceSubmit) {
          return { error: 'You have already submitted a response to this form.' };
        }
      }

      const questions = getAllQuestions(form);
      const cleaned = stripHiddenAnswers(questions, answers);

      const storedAnswers = {};
      Object.entries(cleaned).forEach(([k, v]) => {
        if (v && typeof v === 'object' && v.url?.startsWith?.('data:')) {
          storedAnswers[k] = {
            name: v.name,
            size: v.size,
            type: v.type,
            url: '',
            storedLocally: true,
          };
        } else {
          storedAnswers[k] = v;
        }
      });

      const duplicate = findDuplicateMobile(questions, cleaned, existing);
      if (duplicate && form.settings?.warnDuplicateMobile !== false && !forceSubmit) {
        return {
          error: `This mobile was already used in ${duplicate.previousId}. Click Submit again to continue.`,
          duplicate,
          needsConfirm: true,
        };
      }

      const leadInsight = computeLeadInsight(questions, cleaned);
      const submission = {
        id: generateId('resp'),
        submissionId: generateSubmissionId(form.title),
        formId: targetId,
        formVersion: form.version || 1,
        answers: storedAnswers,
        partnerId: meta.partnerId || meta.partnerId || '',
        partnerName: meta.partnerName || meta.partnerName || '',
        submittedAt: new Date().toISOString(),
        leadInsight,
        duplicateMobile: duplicate || null,
        source: meta.source || 'local',
      };

      // Ensure form exists in admin list
      let nextForms = stateRef.current.forms;
      if (!nextForms.some((f) => f.id === targetId)) {
        nextForms = [
          normalizeForm({
            ...JSON.parse(JSON.stringify(form)),
            id: targetId,
            updatedAt: new Date().toISOString(),
          }),
          ...nextForms,
        ];
      }

      const nextResponses = {
        ...stateRef.current.responses,
        [targetId]: [...(stateRef.current.responses[targetId] || []), submission],
      };

      const result = commit({ forms: nextForms, responses: nextResponses });
      if (!result.ok) {
        showToast('Storage full — response kept in memory only');
      }

      if (form.settings?.allowMultipleResponses === false) {
        localStorage.setItem(`pf-submitted-${targetId}`, '1');
      }

      const deliveryActions = getDeliveryActions(
        form,
        { ...submission, answers: cleaned },
        questions
      );

      const buffer = createWorkbookBuffer(form, nextResponses[targetId] || []);
      void syncLinkedExcel(targetId, buffer).then((sync) => {
        if (sync.ok) {
          /* linked Excel updated silently */
        } else if (sync.reason && sync.reason !== 'not-linked') {
          showToast('Could not update linked Excel. Close the file in Excel and try Open Excel.');
        }
      });

      return {
        submission,
        deliveryActions,
        duplicate,
        leadInsight,
        saved: result.ok,
      };
    } catch (err) {
      console.error(err);
      return { error: 'Could not save response. Please try again.' };
    }
  }, [commit, publishedMap, showToast]);

  const exportToExcel = useCallback(
    (formId, dateFilter = 'all') => {
      const form = stateRef.current.forms.find((f) => f.id === formId);
      if (!form) {
        showToast('Form not found');
        return { ok: false };
      }
      const list = stateRef.current.responses[formId] || [];
      const result = downloadResponsesExcel(form, list, dateFilter);
      showToast(
        result.count
          ? `Excel downloaded — ${result.count} response(s)`
          : 'Excel downloaded — no responses yet (headers only)'
      );
      return result;
    },
    [showToast]
  );

  const getExcelLink = useCallback((formId) => excelLinks[formId] || null, [excelLinks]);

  const linkExcel = useCallback(
    async (formId) => {
      const form = stateRef.current.forms.find((f) => f.id === formId);
      if (!form) {
        showToast('Form not found');
        return { ok: false };
      }
      const list = stateRef.current.responses[formId] || [];
      const buffer = createWorkbookBuffer(form, list);
      const name = suggestedExcelName(form);

      if (!canLinkExcelFile()) {
        downloadResponsesExcel(form, list);
        showToast('Excel file downloaded. Open it, then keep using Download Excel for updates.');
        return { ok: true, downloaded: true };
      }

      try {
        const { info } = await pickAndLinkExcel(formId, name, buffer);
        setExcelLinks(loadExcelMeta());
        showToast(`Linked to ${info.fileName}. New responses will appear in this Excel file.`);
        return { ok: true, info };
      } catch (err) {
        if (err?.name === 'AbortError') return { ok: false, cancelled: true };
        showToast(err?.message || 'Could not link Excel file');
        return { ok: false };
      }
    },
    [showToast]
  );

  const unlinkExcelFile = useCallback(
    async (formId) => {
      await unlinkExcel(formId);
      setExcelLinks(loadExcelMeta());
      showToast('Excel file unlinked');
    },
    [showToast]
  );

  const openExcel = useCallback(
    async (formId) => {
      const form = stateRef.current.forms.find((f) => f.id === formId);
      if (!form) return;
      const list = stateRef.current.responses[formId] || [];
      const buffer = createWorkbookBuffer(form, list);
      const sync = await syncLinkedExcel(formId, buffer);
      if (sync.ok) {
        showToast('Excel file updated. Open it from the folder you saved.');
        return;
      }
      downloadResponsesExcel(form, list);
      showToast('Opened a fresh Excel copy of all responses');
    },
    [showToast]
  );

  const deleteResponse = useCallback(
    (formId, responseId) => {
      const nextResponses = {
        ...stateRef.current.responses,
        [formId]: (stateRef.current.responses[formId] || []).filter((r) => r.id !== responseId),
      };
      commit({ responses: nextResponses });
    },
    [commit]
  );

  const value = useMemo(
    () => ({
      forms,
      profile,
      setProfile: (p) => commit({ profile: typeof p === 'function' ? p(stateRef.current.profile) : p }),
      saveStatus,
      toast,
      showToast,
      saveFormNow,
      createFormFromTemplate,
      createBlank,
      getForm,
      resolveForm,
      updateForm,
      deleteForm,
      duplicateForm,
      publishForm,
      importFormJson,
      getResponses,
      getAllResponsesFlat,
      submitResponse,
      deleteResponse,
      exportToExcel,
      excelLinks,
      getExcelLink,
      linkExcel,
      unlinkExcelFile,
      openExcel,
      canLinkExcel: canLinkExcelFile(),
      publishedMap,
    }),
    [
      forms,
      profile,
      saveStatus,
      toast,
      showToast,
      saveFormNow,
      createFormFromTemplate,
      createBlank,
      getForm,
      resolveForm,
      updateForm,
      deleteForm,
      duplicateForm,
      publishForm,
      importFormJson,
      getResponses,
      getAllResponsesFlat,
      submitResponse,
      deleteResponse,
      exportToExcel,
      excelLinks,
      getExcelLink,
      linkExcel,
      unlinkExcelFile,
      openExcel,
      publishedMap,
      commit,
    ]
  );

  return (
    <FormContext.Provider value={value}>
      {children}
      {toast && <div className="toast">{toast}</div>}
    </FormContext.Provider>
  );
}

export function useForms() {
  const ctx = useContext(FormContext);
  if (!ctx) throw new Error('useForms must be used within FormProvider');
  return ctx;
}
