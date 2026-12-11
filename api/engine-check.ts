import { createGame } from '../src/engine/gameEngine.ts';

export default function handler(_req: unknown, res: { statusCode: number; end: (body: string) => void }) {
  try {
    const result = createGame({ seed: 1, playerDeck: [], opponentDeck: [], duelistId: 1, playerName: 'a', opponentName: 'b' });
    res.statusCode = 200;
    res.end(JSON.stringify({ ok: true, phase: result.state.phase }));
  } catch (error) {
    res.statusCode = 500;
    res.end(String(error));
  }
}
