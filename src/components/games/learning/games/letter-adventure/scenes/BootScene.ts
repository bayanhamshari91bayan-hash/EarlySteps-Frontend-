import Phaser from 'phaser';

import { buildCommonTextures } from '../art/textures';

/** Draws the shared textures and waits for the Arabic font before any world text is made. */
export class BootScene extends Phaser.Scene {
  private readonly onReady: () => void;
  private readonly onFail: (error: unknown) => void;

  constructor(onReady: () => void, onFail: (error: unknown) => void) {
    super({ key: 'boot' });
    this.onReady = onReady;
    this.onFail = onFail;
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#fff9db');
    const fonts =
      typeof document !== 'undefined' && 'fonts' in document
        ? Promise.all([
            document.fonts.load('900 64px "Cairo Variable"', 'ابت'),
            document.fonts.load('800 32px "Cairo Variable"', 'ابت'),
          ]).catch(() => [])
        : Promise.resolve([]);
    Promise.all([fonts, buildCommonTextures(this)])
      .then(() => {
        this.onReady();
      })
      .catch((error: unknown) => {
        this.onFail(error);
      });
  }
}
