import Phaser from 'phaser';

import type { MissionSpec } from './content';
import { VIEW_HEIGHT, VIEW_WIDTH } from './layout';
import { addMetrics, EMPTY_METRICS } from './mission';
import { BootScene } from './scenes/BootScene';
import type { Bridge } from './scenes/bridge';
import { WorldScene } from './scenes/WorldScene';
import type { AdventureController, EngineHooks, EngineOptions } from './types';

/**
 * Creates the Phaser game inside `host` (one canvas, scaled to fit) and returns the controller
 * the React shell uses. This module — and Phaser with it — is loaded only when the adventure
 * starts, so no other page pays for it. `destroy()` removes the canvas, listeners and textures.
 */
export function createAdventure(
  host: HTMLElement,
  options: EngineOptions,
  hooks: EngineHooks,
): AdventureController {
  const bridge: Bridge = {
    hooks,
    options: { ...options },
    input: { left: false, right: false, jumpAt: 0 },
    carry: { ...EMPTY_METRICS },
    reduced:
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  };
  let booted = false;
  let destroyed = false;
  let pending: MissionSpec | null = null;
  let current: MissionSpec | null = null;
  let paused = false;

  const world = new WorldScene(bridge);
  const startWorld = (spec: MissionSpec, keepCarry: boolean) => {
    current = spec;
    if (!keepCarry) bridge.carry = { ...EMPTY_METRICS };
    bridge.input.left = false;
    bridge.input.right = false;
    paused = false;
    const manager = game.scene;
    if (manager.isActive('world') || manager.isPaused('world')) {
      world.scene.restart({ spec });
    } else {
      manager.start('world', { spec });
    }
  };
  const boot = new BootScene(
    () => {
      if (destroyed) return;
      booted = true;
      if (pending) {
        const spec = pending;
        pending = null;
        startWorld(spec, false);
      }
    },
    (error) => {
      hooks.fail(error);
    },
  );

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: host,
    width: VIEW_WIDTH,
    height: VIEW_HEIGHT,
    backgroundColor: '#fff9db',
    transparent: false,
    banner: false,
    audio: { noAudio: true },
    input: { keyboard: false, gamepad: false, touch: true, mouse: true },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    physics: {
      default: 'arcade',
      arcade: { gravity: { x: 0, y: 1500 }, debug: false },
    },
    render: { antialias: true, pixelArt: false, roundPixels: false },
    // Only the first scene starts on its own; the world starts with a mission.
    scene: [boot, world],
  });

  return {
    startMission(spec) {
      if (destroyed) return;
      if (!booted) {
        pending = spec;
        return;
      }
      startWorld(spec, false);
    },
    restart() {
      if (destroyed || !current) return;
      bridge.carry = addMetrics(bridge.carry, world.measures());
      startWorld(current, true);
    },
    input(direction, down) {
      bridge.input[direction] = down;
    },
    jump() {
      bridge.input.jumpAt = performance.now();
    },
    releaseAll() {
      bridge.input.left = false;
      bridge.input.right = false;
    },
    setPaused(next) {
      if (destroyed || next === paused) return;
      paused = next;
      bridge.input.left = false;
      bridge.input.right = false;
      if (next && game.scene.isActive('world')) game.scene.pause('world');
      if (!next && game.scene.isPaused('world')) game.scene.resume('world');
    },
    setAssist(assist) {
      bridge.options.assist = assist;
    },
    hint() {
      if (!destroyed && game.scene.isActive('world')) world.hint();
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      world.abandon();
      if (import.meta.env.DEV) {
        delete (window as unknown as { __letterAdventure?: unknown }).__letterAdventure;
      }
      game.destroy(true);
    },
  };
}
