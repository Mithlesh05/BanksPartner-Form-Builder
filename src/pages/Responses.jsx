import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Copy,
  Download,
  FileSpreadsheet,
  Link2,
  Mail,
  MessageCircle,
  Trash2,
  Unlink,
} from 'lucide-react';
import { useForms } from '../context/FormContext';
import { getAllQuestions } from '../data/templates';
import { formatDateTime } from '../utils/id';
import { openAdminDelivery, formatAnswer } from '../utils/delivery';
import { buildSheetData } from '../utils/export';
import ExportModal from '../components/ExportModal';
import './Responses.css';

export default function Responses() {
  const { formId } = useParams();
  const navigate = useNavigate();
  const {
    getForm,
    getResponses,
    deleteResponse,
    showToast,
    exportToExcel,
    getExcelLink,
    linkExcel,
    unlinkExcelFile,
    openExcel,
  } = useForms();

  const form = getForm(formId);
  const responses = getResponses(formId);
  const excelLink = getExcelLink(formId);

  const [tab, setTab] = useState('sheet');
  const [selectedId, setSelectedId] = useState(responses[0]?.id || null);
  const [showExport, setShowExport] = useState(false);
  const [query, setQuery] = useState('');
  const [linking, setLinking] = useState(false);

  const questions = useMemo(() => (form ? getAllQuestions(form) : []), [form]);
  const selected = responses.find((r) => r.id === selectedId) || responses[responses.length - 1];

  const sheet = useMemo(
    () => (form ? buildSheetData(form, responses) : { header: [], body: [], columns: [] }),
    [form, responses]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [...responses].reverse();
    return [...responses].reverse().filter((r) => {
      const blob = JSON.stringify(r).toLowerCase();
      return blob.includes(q) || String(r.submissionId || '').toLowerCase().includes(q);
    });
  }, [responses, query]);

  const copySheet = async () => {
    const lines = [sheet.header, ...sheet.body].map((row) =>
      row.map((cell) => String(cell ?? '').replace(/\t/g, ' ')).join('\t')
    );
    await navigator.clipboard.writeText(lines.join('\n'));
    showToast('Copied. Paste into Excel with Ctrl+V');
  };

  const handleLinkExcel = async () => {
    setLinking(true);
    await linkExcel(form.id);
    setLinking(false);
  };

  if (!form) {
    return (
      <div className="responses-missing">
        <p>Form not found.</p>
        <Link to="/">Back to home</Link>
      </div>
    );
  }

  return (
    <div className="responses-page">
      <header className="responses-header">
        <button type="button" className="btn btn-ghost" onClick={() => navigate(`/builder/${form.id}`)}>
          <ArrowLeft size={18} /> Back
        </button>
        <div>
          <h1>Responses</h1>
          <p>
            {form.title} · {responses.length} {responses.length === 1 ? 'response' : 'responses'}
          </p>
        </div>
        <div className="responses-header-actions">
          {excelLink ? (
            <>
              <button type="button" className="btn btn-excel" onClick={() => openExcel(form.id)}>
                <FileSpreadsheet size={16} /> Open Excel
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => unlinkExcelFile(form.id)}
                title="Unlink spreadsheet"
              >
                <Unlink size={16} /> Unlink
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-excel"
              onClick={handleLinkExcel}
              disabled={linking}
            >
              <Link2 size={16} /> {linking ? 'Linking…' : 'Link to Excel'}
            </button>
          )}
          <button type="button" className="btn btn-secondary" onClick={() => exportToExcel(form.id)}>
            <Download size={16} /> Download Excel
          </button>
          <button type="button" className="btn btn-secondary" onClick={copySheet}>
            <Copy size={16} /> Copy / paste
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => setShowExport(true)}>
            CSV
          </button>
        </div>
      </header>

      {excelLink && (
        <div className="excel-linked-bar">
          <FileSpreadsheet size={16} />
          Linked to <strong>{excelLink.fileName}</strong>
          <span>New submissions are added to this file automatically.</span>
        </div>
      )}

      <div className="responses-tabs">
        <button
          type="button"
          className={`responses-tab ${tab === 'sheet' ? 'active' : ''}`}
          onClick={() => setTab('sheet')}
        >
          Spreadsheet
        </button>
        <button
          type="button"
          className={`responses-tab ${tab === 'individual' ? 'active' : ''}`}
          onClick={() => setTab('individual')}
        >
          Individual
        </button>
      </div>

      {tab === 'sheet' && (
        <div className="sheet-wrap">
          {!excelLink && (
            <div className="excel-hint">
              <div>
                <strong>Connect this form to Excel</strong>
                <p>
                  Same idea as Google Forms → Sheets. Click <b>Link to Excel</b>, save the file,
                  and every new response is written into it.
                </p>
              </div>
              <button type="button" className="btn btn-excel" onClick={handleLinkExcel} disabled={linking}>
                <FileSpreadsheet size={16} /> Create spreadsheet
              </button>
            </div>
          )}

          {sheet.body.length === 0 ? (
            <div className="empty-state sheet-empty">
              No responses yet. After someone submits, rows will appear here and in your Excel file.
            </div>
          ) : (
            <div className="sheet-scroll">
              <table className="sheet-table">
                <thead>
                  <tr>
                    <th className="sheet-index">#</th>
                    {sheet.header.map((h) => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sheet.body.map((row, i) => (
                    <tr
                      key={responses[i]?.id || i}
                      onClick={() => {
                        setSelectedId(responses[i]?.id);
                        setTab('individual');
                      }}
                    >
                      <td className="sheet-index">{i + 1}</td>
                      {row.map((cell, c) => (
                        <td key={c}>{cell === '' || cell === null || cell === undefined ? '' : String(cell)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'individual' && (
        <div className="responses-layout">
          <aside className="responses-list">
            <input
              className="input"
              placeholder="Search submissions..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {filtered.length === 0 ? (
              <div className="empty-state">No responses yet.</div>
            ) : (
              filtered.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  className={`response-item ${selected?.id === r.id ? 'active' : ''}`}
                  onClick={() => setSelectedId(r.id)}
                >
                  <strong>{r.submissionId}</strong>
                  <span>{formatDateTime(r.submittedAt)}</span>
                  {r.partnerId && <em>Partner: {r.partnerName || r.partnerId}</em>}
                </button>
              ))
            )}
          </aside>

          <main className="responses-detail">
            {!selected ? (
              <div className="empty-state">Select a response</div>
            ) : (
              <>
                <div className="detail-top">
                  <div>
                    <h2>{selected.submissionId}</h2>
                    <p>{formatDateTime(selected.submittedAt)}</p>
                  </div>
                  <div className="detail-actions">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => {
                        const ok = openAdminDelivery(form, selected, questions, 'whatsapp');
                        if (!ok) showToast('Set WhatsApp number in Settings → Delivery');
                      }}
                    >
                      <MessageCircle size={16} /> WhatsApp
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => {
                        const ok = openAdminDelivery(form, selected, questions, 'email');
                        if (!ok) showToast('Add email recipients in Settings → Delivery');
                      }}
                    >
                      <Mail size={16} /> Email
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={() => {
                        if (window.confirm('Delete this response?')) {
                          deleteResponse(form.id, selected.id);
                          setSelectedId(null);
                        }
                      }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
                <table className="answers-table">
                  <thead>
                    <tr>
                      <th>Field</th>
                      <th>Response</th>
                    </tr>
                  </thead>
                  <tbody>
                    {questions
                      .filter((q) => q.type !== 'title' && q.type !== 'image')
                      .map((q) => (
                        <tr key={q.id}>
                          <td>{q.title}</td>
                          <td>{formatAnswer(q, selected.answers?.[q.id])}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </>
            )}
          </main>
        </div>
      )}

      {showExport && <ExportModal form={form} onClose={() => setShowExport(false)} />}
    </div>
  );
}
