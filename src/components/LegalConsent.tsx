import { useEffect, useId, useRef, useState } from 'react';
import { X } from '../ui/icons';
import { useAuthStore } from '../store/authStore';
import { LEGAL_DOCUMENTS, LEGAL_UPDATED_LABEL, type LegalBlock, type LegalDocument, type LegalDocumentId } from '../legal/legalDocuments';

function Block({ block }: { block: LegalBlock }) {
  if (typeof block === 'string') return <p>{block}</p>;
  return <ul>{block.list.map((item) => <li key={item}>{item}</li>)}</ul>;
}

export function LegalDocumentView({ doc }: { doc: LegalDocument }) {
  return (
    <article className="legal-doc" data-testid={`legal-doc-${doc.id}`}>
      <h2>{doc.title}</h2>
      <p className="legal-doc__intro">{doc.intro}</p>
      {doc.sections.map((section) => (
        <section key={section.id} aria-labelledby={`legal-${doc.id}-${section.id}`}>
          <h3 id={`legal-${doc.id}-${section.id}`}>{section.title}</h3>
          {section.body.map((block, index) => <Block key={index} block={block} />)}
        </section>
      ))}
    </article>
  );
}

/** Janela de leitura dos documentos legais (Política de Privacidade e Termos). */
export function LegalDialog({ initial, onClose }: { initial: LegalDocumentId; onClose: () => void }) {
  const [active, setActive] = useState<LegalDocumentId>(initial);
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const previous = document.activeElement as HTMLElement | null;
    const onKey = (event: KeyboardEvent): void => { if (event.key === 'Escape') { event.stopPropagation(); onClose(); } };
    window.addEventListener('keydown', onKey, true);
    return () => { window.removeEventListener('keydown', onKey, true); previous?.focus?.(); };
  }, [onClose]);

  useEffect(() => { bodyRef.current?.scrollTo({ top: 0 }); }, [active]);

  return (
    <div className="legal-dialog" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="legal-dialog__panel" role="dialog" aria-modal="true" aria-labelledby={titleId} data-testid="legal-dialog">
        <header className="legal-dialog__head">
          <h2 id={titleId}>Documentos legais</h2>
          <button ref={closeRef} type="button" className="legal-dialog__close" onClick={onClose} aria-label="Fechar"><X size={18} strokeWidth={1.8} aria-hidden="true" /></button>
        </header>
        <div className="legal-dialog__tabs" role="tablist" aria-label="Documento">
          {(Object.keys(LEGAL_DOCUMENTS) as LegalDocumentId[]).map((id) => (
            <button key={id} type="button" role="tab" aria-selected={active === id} className={active === id ? 'is-active' : undefined} onClick={() => setActive(id)}>{LEGAL_DOCUMENTS[id].short}</button>
          ))}
        </div>
        <div className="legal-dialog__body" ref={bodyRef} tabIndex={0}>
          <LegalDocumentView doc={LEGAL_DOCUMENTS[active]} />
        </div>
        <footer className="legal-dialog__foot"><span>Versão de {LEGAL_UPDATED_LABEL}</span><button type="button" className="btn-ghost" onClick={onClose}>Fechar</button></footer>
      </div>
    </div>
  );
}

/** Caixa obrigatória de aceite. O estado fica no authStore, que também bloqueia o login sem aceite. */
export function LegalConsent({ invalid = false }: { invalid?: boolean }) {
  const accepted = useAuthStore((state) => state.legalAccepted);
  const setAccepted = useAuthStore((state) => state.setLegalAccepted);
  const [open, setOpen] = useState<LegalDocumentId | null>(null);
  const id = useId();
  return (
    <div className={`legal-consent${invalid && !accepted ? ' is-invalid' : ''}`} data-testid="legal-consent">
      <input id={id} type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} required aria-required="true" data-testid="legal-checkbox" />
      <label htmlFor={id}>
        Li e aceito a{' '}
        <button type="button" className="legal-consent__link" onClick={() => setOpen('privacy')}>Política de Privacidade</button>
        {' '}e os{' '}
        <button type="button" className="legal-consent__link" onClick={() => setOpen('terms')}>Termos e Condições</button>.
      </label>
      {open ? <LegalDialog initial={open} onClose={() => setOpen(null)} /> : null}
    </div>
  );
}

/** Links discretos para consulta dos documentos (por exemplo, nas configurações). */
export function LegalLinks() {
  const [open, setOpen] = useState<LegalDocumentId | null>(null);
  return (
    <p className="legal-links" data-testid="legal-links">
      <button type="button" onClick={() => setOpen('privacy')}>Política de Privacidade</button>
      <span aria-hidden="true">·</span>
      <button type="button" onClick={() => setOpen('terms')}>Termos e Condições</button>
      {open ? <LegalDialog initial={open} onClose={() => setOpen(null)} /> : null}
    </p>
  );
}
