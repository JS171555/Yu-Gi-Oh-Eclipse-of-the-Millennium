import { Component, type ReactNode } from 'react';
import { OnlineRecoveryPanel } from './OnlineRecoveryPanel';

interface Props {
  /** Muda a cada snapshot online; ao mudar, a Arena tenta renderizar de novo. */
  resetKey: unknown;
  onReturn: () => void;
  children: ReactNode;
}

interface State { error: Error | null; }

/** Impede que um erro de renderização da Arena deixe a tela preta e sem saída. */
export class DuelErrorBoundary extends Component<Props, State> {
  override state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  override componentDidCatch(error: Error): void {
    console.error('[Arena]', error);
  }

  override componentDidUpdate(prev: Props): void {
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  override render(): ReactNode {
    if (this.state.error) {
      return (
        <OnlineRecoveryPanel
          status="error"
          message="A tela do duelo encontrou um problema. Ela será restaurada no próximo lance; se não voltar, retorne ao lobby."
          onReturn={this.props.onReturn}
        />
      );
    }
    return this.props.children;
  }
}
