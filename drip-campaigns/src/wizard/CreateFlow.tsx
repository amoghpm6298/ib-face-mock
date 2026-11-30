// Create: from scratch or import. Which one was asked on a screen of its
// own; it is a menu on the list's Create button now, so the mode arrives
// already decided and this component only ever shows one of the two.
import { useState } from 'react';
import type { DripCampaign } from '../data/graphTypes';
import { parseCampaignFile } from '../data/ingestCampaign';
import { DripBuilder, type DripBuilderPayload } from './DripBuilder';
import './dripBuilder.css';

export function CreateFlow({
  mode,
  nextId,
  onImported,
  onBack,
  onSaveDraft,
  onSubmit,
}: {
  mode: 'scratch' | 'import';
  nextId: string;
  onImported: (campaign: DripCampaign) => void;
  onBack: () => void;
  onSaveDraft: (payload: DripBuilderPayload) => void;
  onSubmit: (payload: DripBuilderPayload) => void;
}) {
  const [paste, setPaste] = useState('');
  const [error, setError] = useState<string | null>(null);

  function applyText(text: string) {
    const result = parseCampaignFile(text, nextId);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onImported(result.campaign);
  }

  if (mode === 'scratch') {
    return <DripBuilder onBack={onBack} onSaveDraft={onSaveDraft} onSubmit={onSubmit} />;
  }

  return (
      <div className="dcb-mid">
        <div className="dcb-mid-inner" style={{ maxWidth: 640, padding: 24 }}>
          {/* Back goes to the list: there is no choose screen behind this
              any more. */}
          <button className="btn" onClick={onBack}>
            Back
          </button>
          <h1 className="wiz-heading" style={{ marginTop: 16 }}>Import a campaign</h1>
          <p className="wiz-sub">Paste JSON from the campaign designer, or upload the downloaded file.</p>
          <textarea
            className="f-input"
            rows={12}
            value={paste}
            onChange={(e) => setPaste(e.target.value)}
            placeholder="{ &quot;campaign&quot;: { &quot;name&quot;: &quot;…&quot;, &quot;root&quot;: { … } } }"
            style={{ width: '100%', fontFamily: 'monospace', fontSize: 12 }}
          />
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginTop: 12 }}>
            <label className="btn">
              Upload JSON
              <input
                type="file"
                accept="application/json,.json"
                hidden
                onChange={(e) => {
                  const input = e.currentTarget;
                  const file = input.files?.[0];
                  input.value = '';
                  if (!file) return;
                  setError(null);
                  file
                    .text()
                    .then(applyText)
                    .catch(() => setError('That file could not be read.'));
                }}
              />
            </label>
            <button className="btn primary" disabled={!paste.trim()} onClick={() => applyText(paste)}>
              Continue
            </button>
          </div>
          {error ? <p className="wiz-sub" style={{ color: 'var(--error-text)', marginTop: 12 }}>{error}</p> : null}
        </div>
      </div>
  );
}
