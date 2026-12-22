import type { ReactNode } from 'react';
import { CardView } from './CardView';

/**
 * Prévia da própria carta virada para baixo no painel de informações: a face da carta,
 * com exatamente a largura (e proporção) das cartas exibidas no campo, ao lado das informações e ações.
 */
export function FaceDownPreview({ cardId, children }: { cardId: number; children: ReactNode }) {
  return (
    <div className="facedown-preview" data-testid="facedown-preview">
      <div className="facedown-preview__card"><CardView cardId={cardId} useLocalArt showIcons={false} /></div>
      <div className="facedown-preview__body">{children}</div>
    </div>
  );
}
