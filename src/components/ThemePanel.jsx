import { ImagePlus, X } from 'lucide-react';
import { THEME_PRESETS, defaultTheme, resolveTheme } from '../utils/theme';
import './ThemePanel.css';

export default function ThemePanel({ theme, onChange, onClose, onHeaderImageUpload }) {
  const current = resolveTheme(theme);

  const patch = (partial) => onChange({ ...current, ...partial });

  const applyPreset = (preset) => {
    patch({
      preset: preset.id,
      primary: preset.primary,
      accent: preset.accent,
      background: preset.background,
    });
  };

  return (
    <>
    <div className="theme-overlay" onClick={onClose} />
    <aside className="theme-panel" onClick={(e) => e.stopPropagation()}>
      <div className="theme-panel-head">
        <div>
          <h2>Theme</h2>
          <p>Customize how this form looks</p>
        </div>
        <button type="button" className="btn-ghost" onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>
      </div>

      <div className="theme-panel-body">
        <h3>Color</h3>
        <div className="theme-presets">
          {THEME_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={`theme-swatch ${current.preset === preset.id ? 'active' : ''}`}
              title={preset.name}
              onClick={() => applyPreset(preset)}
            >
              <span style={{ background: preset.primary }} />
              <span style={{ background: preset.accent }} />
            </button>
          ))}
        </div>

        <label className="theme-field">
          Header / buttons
          <input
            type="color"
            value={current.primary}
            onChange={(e) => patch({ primary: e.target.value, preset: 'custom' })}
          />
          <span>{current.primary}</span>
        </label>
        <label className="theme-field">
          Accent
          <input
            type="color"
            value={current.accent}
            onChange={(e) => patch({ accent: e.target.value, preset: 'custom' })}
          />
          <span>{current.accent}</span>
        </label>
        <label className="theme-field">
          Background
          <input
            type="color"
            value={current.background}
            onChange={(e) => patch({ background: e.target.value, preset: 'custom' })}
          />
          <span>{current.background}</span>
        </label>

        <h3>Header image</h3>
        {current.headerImage ? (
          <div className="theme-header-preview">
            <img src={current.headerImage} alt="Header" />
            <div className="theme-header-preview-actions">
              <label className="btn btn-secondary">
                Change
                <input type="file" accept="image/*" hidden onChange={onHeaderImageUpload} />
              </label>
              <button type="button" className="btn btn-ghost" onClick={() => patch({ headerImage: '' })}>
                Remove
              </button>
            </div>
          </div>
        ) : (
          <label className="theme-upload">
            <ImagePlus size={18} />
            Upload header image
            <input type="file" accept="image/*" hidden onChange={onHeaderImageUpload} />
          </label>
        )}

        <h3>Header bar</h3>
        <div className="theme-pills">
          <button
            type="button"
            className={current.header !== 'solid' ? 'active' : ''}
            onClick={() => patch({ header: 'gradient' })}
          >
            Gradient
          </button>
          <button
            type="button"
            className={current.header === 'solid' ? 'active' : ''}
            onClick={() => patch({ header: 'solid' })}
          >
            Solid
          </button>
        </div>

        <h3>Font</h3>
        <div className="theme-pills">
          <button
            type="button"
            className={!current.font || current.font === 'sans' ? 'active' : ''}
            onClick={() => patch({ font: 'sans' })}
          >
            Default
          </button>
          <button
            type="button"
            className={current.font === 'serif' ? 'active' : ''}
            onClick={() => patch({ font: 'serif' })}
          >
            Classic
          </button>
          <button
            type="button"
            className={current.font === 'display' ? 'active' : ''}
            onClick={() => patch({ font: 'display' })}
          >
            Formal
          </button>
        </div>

        <button type="button" className="btn btn-secondary theme-reset" onClick={() => onChange(defaultTheme())}>
          Reset to Partner theme
        </button>
      </div>
    </aside>
    </>
  );
}
