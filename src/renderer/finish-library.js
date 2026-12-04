import bubble from './finishes/bubble.js';
import popit from './finishes/popit.js';
import buttons from './finishes/buttons.js';
import keyboard from './finishes/keyboard.js';
import slime from './finishes/slime.js';
import soap from './finishes/soap.js';
import sand from './finishes/sand.js';
import carpet from './finishes/carpet.js';
import foam from './finishes/foam.js';
import zen from './finishes/zen.js';
import beads from './finishes/beads.js';
import paint from './finishes/paint.js';
import mosaic from './finishes/mosaic.js';
import leaf from './finishes/leaf.js';
import spinner from './finishes/spinner.js';
import carwash from './finishes/carwash.js';
import crystal from './finishes/crystal.js';

export const FINISH_LIBRARY = {
  bubble,
  popit,
  buttons,
  keyboard,
  slime,
  soap,
  sand,
  carpet,
  foam,
  zen,
  beads,
  paint,
  mosaic,
  leaf,
  spinner,
  carwash,
  crystal,
};

export function finishesFor(gameId) {
  return FINISH_LIBRARY[gameId] || FINISH_LIBRARY.bubble;
}
