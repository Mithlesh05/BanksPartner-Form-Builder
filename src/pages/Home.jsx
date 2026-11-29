import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Briefcase,
  Building2,
  Copy,
  Download,
  FileStack,
  FileText,
  FolderOpen,
  Handshake,
  Home as HomeIcon,
  Inbox,
  Plus,
  Search,
  Trash2,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import { FORM_TEMPLATES } from '../data/templates';
import { useForms } from '../context/FormContext';
import { formatDate } from '../utils/id';
import { buildPublishUrl } from '../utils/publish';
import './Home.css';

const TEMPLATE_LOOK = {
  blank: { icon: Plus, accent: 'blank' },
  'loan-lead': { icon: Users, accent: 'navy' },
  'personal-loan': { icon: Wallet, accent: 'navy' },
  'home-loan': { icon: HomeIcon, accent: 'navy' },
  'business-loan': { icon: Briefcase, accent: 'navy' },
  'document-collection': { icon: FileStack, accent: 'red' },
  'partner-registration': { icon: UserPlus, accent: 'navy' },
};

export default function Home() {
  const navigate = useNavigate();
  const {
    forms,
    profile,
    createFormFromTemplate,
    getResponses,
    showToast,
    deleteForm,
    duplicateForm,
    publishForm,
    importFormJson,
    exportToExcel,
  } = useForms();
  const [search, setSearch] = useState('');

  const totalSubmissions = useMemo(
    () => forms.reduce((sum, f) => sum + getResponses(f.id).length, 0),
    [forms, getResponses]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return forms;
    return forms.filter((f) => f.title.toLowerCase().includes(q));
  }, [forms, search]);

  const startTemplate = (templateId) => {
    const form = createFormFromTemplate(templateId);
    navigate(`/builder/${form.id}`);
  };

  const copyLink = async (form) => {
    publishForm(form.id);
    const link = buildPublishUrl(form);
    try {
      await navigator.clipboard.writeText(link);
      showToast('Portable link copied');
    } catch {
      showToast('Unable to copy link');
    }
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const form = importFormJson(text);
        showToast('Form imported');
        navigate(`/builder/${form.id}`);
      } catch {
        showToast('Invalid form JSON');
      }
    };
    input.click();
  };

  return (
    <div className="home">
      <header className="home-header">
        <div className="home-brand">
          <img src="/logo.jpg" alt="" className="home-logo" />
          <div className="home-brand-copy">
            <span className="home-brand-text">Partner Forms</span>
            <span className="home-brand-sub">Banking · Loan · DSA</span>
          </div>
        </div>
        <div className="home-header-right">
          <div className="home-search">
            <Search size={16} />
            <input
              type="search"
              placeholder="Search forms"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button type="button" className="btn btn-secondary" onClick={handleImport}>
            Import
          </button>
          <div className="home-profile" title={profile.email}>
            <span className="home-avatar">{(profile.name || 'A').slice(0, 1)}</span>
            <span className="home-profile-name">{profile.name}</span>
          </div>
        </div>
      </header>

      <section className="home-hero">
        <div className="home-hero-inner">
          <div className="home-hero-copy">
            <p className="home-kicker">For banking, loan & referral partners</p>
            <h1>Create. Share. Collect leads.</h1>
            <p className="home-hero-text">
              Simple forms for DSA and referral partners — responses land in Excel,
              WhatsApp, and email automatically.
            </p>
            <div className="home-hero-actions">
              <button type="button" className="btn btn-hero" onClick={() => startTemplate('blank')}>
                <Plus size={18} /> Blank form
              </button>
              <button
                type="button"
                className="btn btn-hero-ghost"
                onClick={() => startTemplate('loan-lead')}
              >
                Use loan lead template
              </button>
            </div>
          </div>
          <div className="home-hero-aside">
            <img src="/logo.jpg" alt="" className="home-hero-logo" />
            <div className="home-stats">
              <div>
                <strong>{forms.length}</strong>
                <span>Forms</span>
              </div>
              <div>
                <strong>{totalSubmissions}</strong>
                <span>Responses</span>
              </div>
              <div>
                <Handshake size={18} />
                <span>Partner ready</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="home-main">
        <section className="home-section">
          <div className="home-section-head">
            <div>
              <h2 className="home-section-title">Start a new form</h2>
              <p className="home-section-sub">Pick a ready banking template or start blank</p>
            </div>
          </div>
          <div className="template-grid">
            {FORM_TEMPLATES.map((tpl) => {
              const look = TEMPLATE_LOOK[tpl.id] || { icon: FileText, accent: 'navy' };
              const Icon = look.icon;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  className={`template-card accent-${look.accent} ${tpl.id === 'blank' ? 'blank' : ''}`}
                  onClick={() => startTemplate(tpl.id)}
                >
                  <div className="template-preview">
                    <span className="template-icon">
                      <Icon size={tpl.id === 'blank' ? 28 : 26} strokeWidth={1.7} />
                    </span>
                  </div>
                  <div className="template-meta">
                    <span className="template-title">{tpl.title}</span>
                    <span className="template-desc">{tpl.description}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="home-section">
          <div className="home-section-head">
            <div>
              <h2 className="home-section-title">Recent forms</h2>
              <p className="home-section-sub">Open, share, or export responses to Excel</p>
            </div>
          </div>
          {filtered.length === 0 ? (
            <div className="empty-panel">
              <FolderOpen size={28} />
              <p>No forms yet. Start with a blank form or pick a template above.</p>
              <button type="button" className="btn btn-primary" onClick={() => startTemplate('blank')}>
                Create your first form
              </button>
            </div>
          ) : (
            <div className="recent-grid">
              {filtered.map((form) => {
                const count = getResponses(form.id).length;
                const status = form.settings?.isOpen === false ? 'Closed' : 'Open';
                return (
                  <article key={form.id} className="recent-card">
                    <div className="recent-stripe" />
                    <div className="recent-top" onClick={() => navigate(`/builder/${form.id}`)}>
                      <div className="recent-icon">
                        <Building2 size={20} />
                      </div>
                      <h3>{form.title || 'Untitled Form'}</h3>
                      <p className="recent-meta">
                        {formatDate(form.updatedAt)} · v{form.version || 1}
                      </p>
                      <div className="recent-pills">
                        <span className={status === 'Open' ? 'pill-open' : 'pill-closed'}>
                          {status}
                        </span>
                        <span className="pill-count">{count} submissions</span>
                      </div>
                    </div>
                    <div className="recent-actions">
                      <button
                        type="button"
                        className="btn btn-text"
                        onClick={() => navigate(`/builder/${form.id}`)}
                      >
                        Open
                      </button>
                      <button
                        type="button"
                        className="btn btn-text"
                        onClick={() => navigate(`/responses/${form.id}`)}
                      >
                        <Inbox size={14} /> Responses
                      </button>
                      <button type="button" className="btn btn-text" onClick={() => copyLink(form)}>
                        <Copy size={14} /> Copy Link
                      </button>
                      <button
                        type="button"
                        className="btn btn-text"
                        onClick={() => exportToExcel(form.id)}
                      >
                        <Download size={14} /> Excel
                      </button>
                      <button
                        type="button"
                        className="btn btn-text"
                        onClick={() => {
                          const copy = duplicateForm(form.id);
                          if (copy) {
                            showToast('Form duplicated');
                            navigate(`/builder/${copy.id}`);
                          }
                        }}
                      >
                        Duplicate
                      </button>
                      <button
                        type="button"
                        className="btn btn-text danger-text"
                        onClick={() => {
                          if (window.confirm(`Delete "${form.title}"?`)) {
                            deleteForm(form.id);
                            showToast('Form deleted');
                          }
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
