import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Eye, FileSpreadsheet, Inbox, Palette, Save, Settings, Share2, Trash2 } from 'lucide-react';
import { useForms } from '../context/FormContext';
import {
  createBankingQuestion,
  createQuestion,
  createSection,
  getAllQuestions,
} from '../data/templates';
import { generateId } from '../utils/id';
import QuestionBlock from '../components/QuestionBlock';
import FloatingToolbar from '../components/FloatingToolbar';
import ShareModal from '../components/ShareModal';
import ThemePanel from '../components/ThemePanel';
import { getThemeStyle } from '../utils/theme';
import './FormBuilder.css';

export default function FormBuilder() {
  const { formId } = useParams();
  const navigate = useNavigate();
  const { getForm, updateForm, saveStatus, saveFormNow, exportToExcel } = useForms();
  const form = getForm(formId);

  const [selectedId, setSelectedId] = useState(null);
  const [activeSectionId, setActiveSectionId] = useState(null);
  const [showShare, setShowShare] = useState(false);
  const [showTheme, setShowTheme] = useState(false);
  const [dragId, setDragId] = useState(null);

  const sections = form?.sections || [];
  const currentSectionId = activeSectionId || sections[0]?.id;
  const currentSection = sections.find((s) => s.id === currentSectionId) || sections[0];
  const allQuestions = useMemo(() => (form ? getAllQuestions(form) : []), [form]);

  if (!form) {
    return (
      <div className="builder-missing">
        <p>Form not found.</p>
        <Link to="/">Back to home</Link>
      </div>
    );
  }

  const patchForm = (partial) => updateForm(form.id, partial);

  const updateSection = (sectionId, updater) => {
    updateForm(form.id, (f) => ({
      ...f,
      sections: f.sections.map((s) => {
        if (s.id !== sectionId) return s;
        return typeof updater === 'function' ? updater(s) : { ...s, ...updater };
      }),
    }));
  };

  const updateQuestion = (sectionId, questionId, changes) => {
    updateSection(sectionId, (s) => ({
      ...s,
      questions: s.questions.map((q) => (q.id === questionId ? { ...q, ...changes } : q)),
    }));
  };

  const insertQuestion = (question, afterId = selectedId) => {
    const sectionId = currentSection?.id;
    if (!sectionId) return;

    updateSection(sectionId, (s) => {
      const questions = [...s.questions];
      const idx = afterId ? questions.findIndex((q) => q.id === afterId) : -1;
      if (idx >= 0) questions.splice(idx + 1, 0, question);
      else questions.push(question);
      return { ...s, questions };
    });
    setSelectedId(question.id);
  };

  const addQuestion = (type = 'short') => insertQuestion(createQuestion(type));
  const addBankingField = (key) => insertQuestion(createBankingQuestion(key));
  const addTitle = () => insertQuestion(createQuestion('title'));

  const addImage = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return;
      if (file.size > 800 * 1024) {
        alert('Please use an image under 800KB for reliable sharing.');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        insertQuestion({
          ...createQuestion('image'),
          title: file.name,
          imageUrl: reader.result,
          type: 'image',
        });
      };
      reader.readAsDataURL(file);
    };
    input.click();
  };

  const addSection = () => {
    const section = createSection();
    updateForm(form.id, (f) => ({
      ...f,
      sections: [...f.sections, section],
    }));
    setActiveSectionId(section.id);
    setSelectedId(section.questions[0]?.id || null);
  };

  const deleteSection = (sectionId) => {
    if (sections.length <= 1) return;
    if (!window.confirm('Delete this section and its questions?')) return;
    updateForm(form.id, (f) => ({
      ...f,
      sections: f.sections.filter((s) => s.id !== sectionId),
    }));
    setActiveSectionId(null);
  };

  const duplicateQuestion = (sectionId, question) => {
    const copy = { ...JSON.parse(JSON.stringify(question)), id: generateId('q') };
    updateSection(sectionId, (s) => {
      const questions = [...s.questions];
      const idx = questions.findIndex((q) => q.id === question.id);
      questions.splice(idx + 1, 0, copy);
      return { ...s, questions };
    });
    setSelectedId(copy.id);
  };

  const deleteQuestion = (sectionId, questionId) => {
    updateSection(sectionId, (s) => {
      const questions = s.questions.filter((q) => q.id !== questionId);
      return {
        ...s,
        questions: questions.length ? questions : [createQuestion('short')],
      };
    });
    if (selectedId === questionId) setSelectedId(null);
  };

  const onDrop = (targetId) => {
    if (!dragId || dragId === targetId || !currentSection) return;
    updateSection(currentSection.id, (s) => {
      const questions = [...s.questions];
      const from = questions.findIndex((q) => q.id === dragId);
      const to = questions.findIndex((q) => q.id === targetId);
      if (from < 0 || to < 0) return s;
      const [item] = questions.splice(from, 1);
      questions.splice(to, 0, item);
      return { ...s, questions };
    });
    setDragId(null);
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 500 * 1024) {
      alert('Logo should be under 500KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => patchForm({ logo: reader.result });
    reader.readAsDataURL(file);
  };

  const patchTheme = (partial) => {
    updateForm(form.id, (f) => ({
      ...f,
      settings: {
        ...(f.settings || {}),
        theme: { ...(f.settings?.theme || {}), ...partial },
      },
    }));
  };

  const handleHeaderImageUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('Please choose an image file.');
      return;
    }
    if (file.size > 1024 * 1024) {
      alert('Header image should be under 1MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => patchTheme({ headerImage: reader.result });
    reader.readAsDataURL(file);
  };

  return (
    <div
      className="builder"
      style={getThemeStyle(form.settings?.theme)}
      onClick={() => setSelectedId(null)}
    >
      <header className="builder-header">
        <div className="builder-header-left">
          <button type="button" className="btn btn-ghost builder-back" onClick={() => navigate('/')}>
            <ArrowLeft size={18} />
            <span>Back</span>
          </button>
          <div className="builder-brand-chip">
            <img src="/logo.jpg" alt="" className="builder-brand-logo" />
            <div className="builder-title-wrap">
              <input
                className="builder-title-input"
                value={form.title}
                onChange={(e) => patchForm({ title: e.target.value })}
                onClick={(e) => e.stopPropagation()}
                placeholder="Untitled Form"
              />
              <div className="builder-meta-line">
                <span className="builder-product">Partner Forms</span>
                <span className="builder-dot">·</span>
                <span className={`save-status ${saveStatus}`}>
                  {saveStatus === 'saving' && 'Saving'}
                  {saveStatus === 'saved' && 'Saved'}
                  {saveStatus === 'error' && 'Save failed'}
                </span>
                <span className="version-pill">v{form.version || 1}</span>
              </div>
            </div>
          </div>
        </div>
        <div className="builder-header-right">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => saveFormNow(form.id)}
            title="Save form to this browser"
          >
            <Save size={15} /> Save
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              saveFormNow(form.id);
              navigate(`/preview/${form.id}`);
            }}
          >
            <Eye size={17} /> Preview
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={(e) => {
              e.stopPropagation();
              setShowTheme(true);
            }}
          >
            <Palette size={17} /> Theme
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => navigate(`/settings/${form.id}`)}
          >
            <Settings size={17} /> Settings
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => navigate(`/responses/${form.id}`)}
          >
            <Inbox size={17} /> Responses
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => exportToExcel(form.id)}
            title="Download responses as Excel"
          >
            <FileSpreadsheet size={17} /> Excel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              saveFormNow(form.id);
              setShowShare(true);
            }}
          >
            <Share2 size={15} /> Share
          </button>
        </div>
      </header>

      {sections.length > 0 && (
        <div className="section-tabs">
          {sections.map((s, i) => (
            <div key={s.id} className="section-tab-wrap">
              <button
                type="button"
                className={`section-tab ${s.id === currentSection.id ? 'active' : ''}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveSectionId(s.id);
                }}
              >
                {s.title || `Section ${i + 1}`}
              </button>
              {sections.length > 1 && s.id === currentSection.id && (
                <button
                  type="button"
                  className="section-delete"
                  title="Delete section"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteSection(s.id);
                  }}
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="builder-layout">
        <div className="builder-canvas" onClick={() => setSelectedId(null)}>
          <div className="form-sheet" onClick={(e) => e.stopPropagation()}>
            <div className={`form-header-block ${form.settings?.theme?.headerImage ? 'has-banner' : ''}`}>
              {form.settings?.theme?.headerImage ? (
                <div className="form-header-banner">
                  <img src={form.settings.theme.headerImage} alt="" />
                  <div className="form-banner-actions">
                    <label className="banner-btn">
                      Change image
                      <input type="file" accept="image/*" hidden onChange={handleHeaderImageUpload} />
                    </label>
                    <button
                      type="button"
                      className="banner-btn ghost"
                      onClick={() => patchTheme({ headerImage: '' })}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <div className="form-header-accent" />
              )}
              {!form.settings?.theme?.headerImage && (
                <div className="form-logo-row">
                  <div className="form-logo-frame">
                    <img src={form.logo || '/logo.jpg'} alt="Logo" className="form-logo" />
                  </div>
                  <div className="form-logo-meta">
                    <span className="form-brand-label">Partner Forms</span>
                    <span className="form-brand-sub">Banking · Loan · DSA</span>
                    <div className="form-header-links">
                      <label className="logo-change">
                        Change logo
                        <input type="file" accept="image/*" hidden onChange={handleLogoUpload} />
                      </label>
                      <label className="logo-change">
                        Upload header image
                        <input type="file" accept="image/*" hidden onChange={handleHeaderImageUpload} />
                      </label>
                    </div>
                  </div>
                </div>
              )}
              <input
                className="input-title form-title-field"
                value={form.title}
                onChange={(e) => patchForm({ title: e.target.value })}
                placeholder="Untitled form"
              />
              <textarea
                className="input-desc form-desc-field"
                value={form.description || ''}
                onChange={(e) => patchForm({ description: e.target.value })}
                placeholder="Add a description so partners know what to fill"
                rows={2}
              />
              {sections.length > 1 && (
                <div className="section-header-edit">
                  <input
                    className="input-underline"
                    style={{ fontSize: 16, fontWeight: 600 }}
                    value={currentSection.title}
                    onChange={(e) => updateSection(currentSection.id, { title: e.target.value })}
                    placeholder="Section title"
                  />
                  <input
                    className="input-underline"
                    value={currentSection.description || ''}
                    onChange={(e) =>
                      updateSection(currentSection.id, { description: e.target.value })
                    }
                    placeholder="Section description"
                  />
                </div>
              )}
            </div>

            {(currentSection?.questions || []).map((question) =>
              question.type === 'image' ? (
                <div
                  key={question.id}
                  className={`question-block ${selectedId === question.id ? 'selected' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedId(question.id);
                  }}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => onDrop(question.id)}
                >
                  <div className="question-accent" />
                  {question.imageUrl && (
                    <img src={question.imageUrl} alt={question.title} className="inline-image" />
                  )}
                  {selectedId === question.id && (
                    <div className="question-footer">
                      <button
                        type="button"
                        className="btn btn-danger"
                        onClick={() => deleteQuestion(currentSection.id, question.id)}
                      >
                        Delete image
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div
                  key={question.id}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => onDrop(question.id)}
                >
                  <QuestionBlock
                    question={question}
                    selected={selectedId === question.id}
                    onSelect={() => setSelectedId(question.id)}
                    onChange={(changes) =>
                      updateQuestion(currentSection.id, question.id, changes)
                    }
                    onDuplicate={() => duplicateQuestion(currentSection.id, question)}
                    onDelete={() => deleteQuestion(currentSection.id, question.id)}
                    allQuestions={allQuestions}
                    dragHandleProps={{
                      draggable: true,
                      onDragStart: (e) => {
                        e.stopPropagation();
                        setDragId(question.id);
                      },
                      onDragEnd: () => setDragId(null),
                    }}
                  />
                </div>
              )
            )}
          </div>
        </div>

        <FloatingToolbar
          onAddQuestion={addQuestion}
          onAddBankingField={addBankingField}
          onAddTitle={addTitle}
          onAddImage={addImage}
          onAddSection={addSection}
        />
      </div>

      {showShare && <ShareModal form={form} onClose={() => setShowShare(false)} />}
      {showTheme && (
        <ThemePanel
          theme={form.settings?.theme}
          onChange={(theme) =>
            updateForm(form.id, (f) => ({
              ...f,
              settings: { ...(f.settings || {}), theme },
            }))
          }
          onHeaderImageUpload={handleHeaderImageUpload}
          onClose={() => setShowTheme(false)}
        />
      )}
    </div>
  );
}
