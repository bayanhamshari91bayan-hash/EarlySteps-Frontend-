import type Phaser from 'phaser';

import { PICTURE_KEYS, type WorldId } from '../content';
import { HERO_FRAME, HERO_FRAME_COUNT, heroSheetSvg } from './hero';
import { OBJECTS } from './objects';
import { pictureSvg, svgDataUri } from './pictures';
import { worldArt } from './worlds';

/**
 * Turns the SVG illustrations into Phaser canvas textures, once per game. World textures are
 * built only when that world is first visited, so the first level appears quickly.
 */

function loadImage(svg: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      resolve(image);
    };
    image.onerror = () => {
      reject(new Error('Could not draw a game illustration.'));
    };
    image.src = svgDataUri(svg);
  });
}

async function addTexture(
  scene: Phaser.Scene,
  key: string,
  svg: string,
  width: number,
  height: number,
): Promise<void> {
  if (scene.textures.exists(key)) return;
  const image = await loadImage(svg);
  if (scene.textures.exists(key)) return;
  const texture = scene.textures.createCanvas(key, width, height);
  if (!texture) throw new Error('Canvas textures are not available.');
  texture.context.drawImage(image, 0, 0, width, height);
  texture.refresh();
}

/** Hero sprite sheet, objects and the word pictures (shared by every world). */
export async function buildCommonTextures(scene: Phaser.Scene): Promise<void> {
  if (!scene.textures.exists('hero')) {
    const width = HERO_FRAME.width * HERO_FRAME_COUNT;
    const image = await loadImage(heroSheetSvg());
    if (!scene.textures.exists('hero')) {
      const texture = scene.textures.createCanvas('hero', width, HERO_FRAME.height);
      if (!texture) throw new Error('Canvas textures are not available.');
      texture.context.drawImage(image, 0, 0, width, HERO_FRAME.height);
      for (let i = 0; i < HERO_FRAME_COUNT; i += 1) {
        texture.add(i, 0, i * HERO_FRAME.width, 0, HERO_FRAME.width, HERO_FRAME.height);
      }
      texture.refresh();
    }
  }
  await Promise.all([
    ...OBJECTS.map((object) =>
      addTexture(scene, object.key, object.svg, object.width, object.height),
    ),
    ...PICTURE_KEYS.map((key) => addTexture(scene, `pic-${key}`, pictureSvg(key), 200, 200)),
  ]);
}

export async function buildWorldTextures(scene: Phaser.Scene, world: WorldId): Promise<void> {
  if (scene.textures.exists(`sky-${world}`)) return;
  const art = worldArt(world);
  await Promise.all([
    addTexture(scene, `sky-${world}`, art.sky, 1280, 720),
    addTexture(scene, `far-${world}`, art.far, 1280, 720),
    addTexture(scene, `mid-${world}`, art.mid, 1280, 720),
    addTexture(scene, `ground-${world}`, art.ground, 256, 96),
    addTexture(scene, `platform-${world}`, art.platform, 192, 48),
    ...art.props.map((prop) =>
      addTexture(scene, `prop-${world}-${prop.key}`, prop.svg, prop.width, prop.height),
    ),
  ]);
}
