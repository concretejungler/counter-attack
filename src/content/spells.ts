import type { SpellDef } from '../sim/types';

/** Household Sorcery — Phase 1 grimoire. Mana ("Static Charge") builds from kills and sweeping. */
export const SPELL_DEFS: Record<string, SpellDef> = {
  'lemon-smite': {
    id: 'lemon-smite', name: 'Lemon Fresh Smite',
    cost: 32, cooldown: 11, kind: 'bolt', power: 45, radius: 1.6,
    desc: 'Citrus lightning. Smells amazing. Hurts considerably.',
  },
  'forbidden-slipper': {
    id: 'forbidden-slipper', name: 'The Forbidden Slipper',
    cost: 50, cooldown: 22, kind: 'lane', power: 120, radius: 1.0,
    desc: 'The universal mom-weapon, launched down an entire lane. Physics apologize afterward.',
  },
  'five-second-rule': {
    id: 'five-second-rule', name: 'Five-Second Rule',
    cost: 70, cooldown: 60, kind: 'timestop', power: 5,
    desc: 'Stop time for exactly five seconds. The critters freeze mid-step. Your towers do NOT.',
  },
  'new-lemon-scent': {
    id: 'new-lemon-scent', name: 'New Lemon Scent',
    cost: 40, cooldown: 28, kind: 'cleanse', power: 0,
    desc: 'Cleanses board slime and soaks up half the loose crumbs straight into the bank. The Scent Meter weeps citrus tears.',
  },
  'mystery-leftovers': {
    id: 'mystery-leftovers', name: 'Mystery Leftovers',
    cost: 30, cooldown: 18, kind: 'gamble', power: 0, radius: 2.2,
    desc: 'Place a cursed Tupperware. Jackpot? Buff? Friendly gas? Or was that... moving? Gambling, as a spell.',
  },
  'insurance-claim': {
    id: 'insurance-claim', name: 'Insurance Claim',
    cost: 55, cooldown: 70, kind: 'repair', power: 0,
    desc: 'Every collapsed tower stands back up, every jam clears, every trap re-arms. The paperwork was worth it.',
  },
  'static-discharge': {
    id: 'static-discharge', name: 'Static Discharge',
    cost: 60, cooldown: 45, kind: 'handBuff', power: 30, radius: 3.2,
    desc: 'Chain lightning leaps from your fingertip — and for eight seconds, everything the Hand touches gets zapped.',
  },
  'moooom': {
    id: 'moooom', name: 'MOOOOM!',
    cost: 90, cooldown: 150, kind: 'momHand', power: 99999, radius: 1.2,
    desc: 'The ultimate escalation. Mom\'s hand descends from on high and a lane simply stops existing.',
  },
};
