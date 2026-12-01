import { db } from '../data';
import type { GameEvent, GameState } from '../types/game';
import { otherPlayer, type PlayerId } from '../types/player';
import { TERRAIN_PT } from './labels';
import { useUiStore } from './uiStore';

const name = (id: number) => db.getCard(id).name;

function who(game: GameState, p: PlayerId): string {
  return p === 'player' ? 'Você' : game.players.opponent.name;
}

/** Mensagens em português para os eventos de uma ação (sem revelar monstros ocultos do oponente). */
export function describeEvents(events: readonly GameEvent[], game: GameState, prev: GameState | null): string[] {
  const out: string[] = [];
  for (const e of events) {
    switch (e.type) {
      case 'summon':
        if (e.faceDown && e.player === 'opponent') out.push(`${who(game, e.player)} baixou um monstro virado para baixo.`);
        else out.push(`${who(game, e.player)} ${e.faceDown ? 'baixou' : 'invocou'} ${name(e.cardId)}${e.faceDown ? ' virado para baixo' : e.position === 'defense' ? ' em defesa' : ' em ataque'}.`);
        break;
      case 'fusion':
        for (const s of e.steps) {
          if (s.kind === 'fusion') out.push(`Fusão: ${name(s.inputs[0])} + ${name(s.inputs[1])} → ${name(s.output)}!`);
        }
        break;
      case 'equip': {
        const target = game.players[e.player].monsters[e.slot];
        out.push(`${name(e.equipId)} equipou ${target ? name(target.cardId) : 'um monstro'}.`);
        break;
      }
      case 'magic':
        out.push(`${who(game, e.player)} usou ${name(e.cardId)}.`);
        break;
      case 'set-spell':
        out.push(`${who(game, e.player)} baixou uma carta.`);
        break;
      case 'ritual':
        out.push(`Ritual: ${name(e.resultId)} foi invocado!`);
        break;
      case 'terrain':
        out.push(`Terreno alterado: ${TERRAIN_PT[e.terrain]}.`);
        break;
      case 'position':
        break;
      case 'attack': {
        const attacker = prev?.players[e.attacker].monsters[e.attackerSlot];
        const an = attacker ? (attacker.faceDown && e.attacker === 'opponent' ? 'Um monstro oculto' : name(attacker.cardId)) : 'Um monstro';
        if (e.target === 'direct') out.push(`${an} ataca diretamente!`);
        else {
          const t = prev?.players[otherPlayer(e.attacker)].monsters[e.target];
          out.push(`${an} ataca ${t && !t.faceDown ? name(t.cardId) : 'um monstro oculto'}.`);
        }
        break;
      }
      case 'flip':
        out.push(`${name(e.cardId)} foi revelado.`);
        break;
      case 'destroyed':
        out.push(`${name(e.cardId)} foi destruído.`);
        break;
      case 'damage':
        out.push(`${who(game, e.player)} perdeu ${e.amount} LP.`);
        break;
      case 'heal':
        out.push(`${who(game, e.player)} recuperou ${e.amount} LP.`);
        break;
      case 'turn-start':
      case 'draw':
      case 'game-over':
        break;
    }
  }
  return out;
}

/** Converte eventos do motor em mensagens, classes de animação, fantasmas e números flutuantes. */
export function runEventFx(events: readonly GameEvent[], game: GameState, prev: GameState | null): void {
  const ui = useUiStore.getState();
  const fx: Record<string, string> = {};
  const put = (key: string, cls: string) => {
    if (!(key in fx)) fx[key] = cls;
  };
  let fusionPending = false;
  let drawn = 0;

  for (const e of events) {
    switch (e.type) {
      case 'turn-start':
        ui.showBanner(e.player === 'player' ? 'Seu turno' : `Turno de ${game.players.opponent.name}`);
        break;
      case 'draw':
        if (e.player === 'player') drawn++;
        break;
      case 'fusion':
        fusionPending = true;
        break;
      case 'summon':
        fx[`${e.player}:${e.slot}`] = e.faceDown
          ? `fx-set-${e.player}`
          : fusionPending
            ? `fx-fusion-${e.player}`
            : `fx-summon-${e.player}`;
        fusionPending = false;
        break;
      case 'equip':
        put(`${e.player}:${e.slot}`, 'fx-equip');
        break;
      case 'set-spell':
        fx[`${e.player}:spell:${e.slot}`] = `fx-spell-${e.player}`;
        break;
      case 'ritual':
        fusionPending = true;
        break;
      case 'attack':
        fx[`${e.attacker}:${e.attackerSlot}`] = e.attacker === 'player' ? 'fx-lunge-up' : 'fx-lunge-down';
        if (e.target !== 'direct') put(`${otherPlayer(e.attacker)}:${e.target}`, 'fx-hit');
        break;
      case 'flip':
        put(`${e.player}:${e.slot}`, 'fx-flip');
        break;
      case 'position':
        if (prev?.players[e.player].monsters[e.slot]?.faceDown && !e.faceDown) put(`${e.player}:${e.slot}`, 'fx-flip');
        break;
      case 'destroyed':
        ui.addGhost({ player: e.player, slot: e.slot, cardId: e.cardId });
        break;
      case 'damage':
        ui.addFloater({ player: e.player, text: `-${e.amount}`, kind: 'damage' });
        put(`lp:${e.player}`, 'fx-lp');
        break;
      case 'heal':
        ui.addFloater({ player: e.player, text: `+${e.amount}`, kind: 'heal' });
        break;
      default:
        break;
    }
  }
  if (drawn > 0) ui.setFreshDraw(drawn);
  if (Object.keys(fx).length > 0) ui.addFx(fx, 1200);
  const msgs = describeEvents(events, game, prev);
  if (msgs.length > 0) ui.pushLog(msgs);
}
