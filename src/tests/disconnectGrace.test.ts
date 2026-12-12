import { describe, expect, it } from 'vitest';
import { hasExpiredDisconnect, nextDisconnectDeadline, type DisconnectLedger } from '../online/disconnectGrace';

describe('janela de reconexão PvP', () => {
  const graceMs = 30_000;

  it('usa o prazo do participante desconectado há mais tempo', () => {
    expect(nextDisconnectDeadline({ player: 10_000, opponent: 18_000 }, graceMs)).toBe(40_000);
  });

  it('não agenda expiração se todos já retomaram a conexão', () => {
    expect(nextDisconnectDeadline({}, graceMs)).toBeNull();
    expect(hasExpiredDisconnect({}, 90_000, graceMs)).toBe(false);
  });

  it('expira somente quando algum assento ultrapassa sua própria tolerância', () => {
    expect(hasExpiredDisconnect({ player: 10_000, opponent: 18_000 }, 39_999, graceMs)).toBe(false);
    expect(hasExpiredDisconnect({ player: 10_000, opponent: 18_000 }, 40_000, graceMs)).toBe(true);
  });

  it('reiniciar o prazo após reconexão preserva a desconexão mais recente', () => {
    const disconnectedAt: DisconnectLedger = { player: 10_000, opponent: 18_000 };
    delete disconnectedAt.player;
    expect(nextDisconnectDeadline(disconnectedAt, graceMs)).toBe(48_000);
    expect(hasExpiredDisconnect(disconnectedAt, 40_000, graceMs)).toBe(false);
  });
});
