import { useEffect, useRef, useState } from 'react';
import {
  FilePlus2,
  Heading,
  Image as ImageIcon,
  Plus,
  Rows3,
} from 'lucide-react';
import { BANKING_FIELDS, QUESTION_TYPES } from '../data/templates';
import './FloatingToolbar.css';

export default function FloatingToolbar({
  onAddQuestion,
  onAddBankingField,
  onAddTitle,
  onAddImage,
  onAddSection,
}) {
  const [menu, setMenu] = useState(null);
  const ref = useRef(null);

  useEffect(() => {
    const close = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setMenu(null);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  return (
    <aside className="floating-toolbar" ref={ref}>
      <button
        type="button"
        className="ft-btn"
        title="Add question"
        onClick={() => setMenu(menu === 'question' ? null : 'question')}
      >
        <Plus size={20} />
      </button>
      <button
        type="button"
        className="ft-btn"
        title="Import / Add from template"
        onClick={() => setMenu(menu === 'template' ? null : 'template')}
      >
        <FilePlus2 size={20} />
      </button>
      <button type="button" className="ft-btn" title="Add title and description" onClick={onAddTitle}>
        <Heading size={20} />
      </button>
      <button type="button" className="ft-btn" title="Add image" onClick={onAddImage}>
        <ImageIcon size={20} />
      </button>
      <button type="button" className="ft-btn" title="Add section" onClick={onAddSection}>
        <Rows3 size={20} />
      </button>

      {menu === 'question' && (
        <div className="ft-menu">
          <div className="ft-menu-title">Question type</div>
          {QUESTION_TYPES.map((t) => (
            <button
              key={t.type}
              type="button"
              className="ft-menu-item"
              onClick={() => {
                onAddQuestion(t.type);
                setMenu(null);
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}

      {menu === 'template' && (
        <div className="ft-menu wide">
          <div className="ft-menu-title">Banking fields</div>
          {BANKING_FIELDS.map((f) => (
            <button
              key={f.key}
              type="button"
              className="ft-menu-item"
              onClick={() => {
                onAddBankingField(f.key);
                setMenu(null);
              }}
            >
              {f.title}
            </button>
          ))}
        </div>
      )}
    </aside>
  );
}
