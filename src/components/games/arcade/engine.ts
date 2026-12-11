import { scenery } from './scenery';
import Phaser from 'phaser';
import { actor, landscape, theme, token } from './art';
import { Run, type Item, type Mission } from './missions';
import type { SoundEffect } from '@/components/players/soundEffects';

export interface View {
  message: string;
  points: number;
  order: string[];
  done: boolean;
  mistakes: number;
  held: string;
  hint: string;
}
export interface Hooks {
  update: (v: View) => void;
  choose: (id: string) => void;
  sound: (fx: SoundEffect) => void;
  ready: () => void;
  fail: () => void;
}
type Direction = 'left' | 'right' | 'up' | 'down';
interface Orb {
  item: Item;
  image: Phaser.GameObjects.Image;
  x: number;
  y: number;
  mark: Phaser.GameObjects.Text;
}
export function launch(
  host: HTMLElement,
  id: string,
  mission: Mission,
  small: boolean,
  hooks: Hooks,
) {
  const width = Math.max(440, Math.min(940, host.clientWidth)),
    height = 480;
  const run = new Run(mission),
    [land, kind, , , deep, accent] = theme(id);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const swim = ['sea', 'reef', 'orbit', 'sky', 'aurora'].includes(land);
  const keys = new Set<Direction>();
  let stopped = false,
    paused = false,
    selection: string[] = [],
    hint = '',
    showing = false;
  const orbs: Orb[] = [];
  let goal: Orb | undefined, queued: Orb | undefined, walk: number | undefined;
  let hero: Phaser.Physics.Arcade.Sprite | undefined,
    scene: Phaser.Scene | undefined,
    stepMaze: ((dir: Direction) => void) | undefined;
  let tx = 0,
    ty = 0,
    lastMove = 0,
    drag: Orb | undefined,
    ghost: Phaser.GameObjects.Image | undefined;
  const publish = () => {
    if (!stopped)
      hooks.update({
        message: run.message,
        points: run.points,
        order: [...run.order],
        done: run.done,
        mistakes: run.mistakes,
        held: mission.items.find((t) => t.id === run.held)?.label ?? '',
        hint,
      });
  };
  function paint(
    s: Phaser.Scene,
    key: string,
    w: number,
    h: number,
    draw: (c: CanvasRenderingContext2D) => void,
  ) {
    if (s.textures.exists(key)) return key;
    const tex = s.textures.createCanvas(key, w, h);
    if (!tex) throw new Error('Canvas unavailable');
    draw(tex.context);
    tex.refresh();
    return key;
  }
  function burst(x: number, y: number) {
    if (!scene || reduced) return;
    for (let i = 0; i < 14; i++) {
      const a = (i * Math.PI) / 7;
      const p = scene.add.star(x, y, 5, 3, 8, [0xffdf58, 0xffffff, 0x76fadc][i % 3]).setDepth(12);
      scene.tweens.add({
        targets: p,
        x: x + Math.cos(a) * 92,
        y: y + Math.sin(a) * 82 - 23,
        alpha: 0,
        angle: 170,
        duration: 520,
        onComplete: () => {
          p.destroy();
        },
      });
    }
  }
  function refresh() {
    for (const o of orbs) {
      const hidden = mission.mode === 'pairs' && !run.opened.includes(o.item.id);
      o.image
        .setTexture(hidden ? 'shell' : 'pick-' + o.item.id)
        .setVisible(!run.taken.has(o.item.id) && run.held !== o.item.id);
      const n = selection.indexOf(o.item.id);
      o.mark.setText(n < 0 ? '' : String(n + 1)).setVisible(n >= 0);
    }
    publish();
  }
  let decorate: ReturnType<typeof scenery> | undefined;
  const covers = new Map<string, Phaser.GameObjects.Image>();
  const cleared = new Set<string>();
  let letter: Orb | undefined;
  function interact(o: Orb, deliver = false) {
    if (!scene || run.done || run.locked || showing || !o.image.visible) return;
    if (mission.mode === 'plan') {
      hooks.choose(o.item.id);
      hooks.sound('tap');
      return;
    }
    const cover = covers.get(o.item.id);
    if (cover?.visible) {
      cleared.add(o.item.id);
      cover.setVisible(false);
      burst(o.image.x, o.image.y);
      run.message =
        id === 'word-scramble'
          ? 'كشفت حرفاً! المسه إذا كان التالي.'
          : 'وجدت مخبأً! المس ما تبحث عنه.';
      publish();
      return;
    }
    if (id === 'word-reading' && !deliver) {
      letter = o;
      run.message =
        'تحمل رسالة «' + o.item.label + '». أوصلها إلى صندوق البريد الأحمر أو اختر رسالة أخرى.';
      publish();
      return;
    }
    const result = run.choose(o.item);
    if (mission.mode === 'pairs' && !reduced) {
      scene.tweens.add({ targets: o.image, scaleX: { from: 0.05, to: 1 }, duration: 200 });
    }
    hooks.sound(result === true ? 'correct' : 'tap');
    if (result) {
      decorate?.(run.order, o.item.label, run.done);
      burst(o.image.x, o.image.y);
      if (hero && !reduced)
        scene.tweens.add({ targets: hero, angle: 12, yoyo: true, duration: 135 });
    }
    if (run.needsRevealDelay())
      scene.time.delayedCall(1150, () => {
        run.locked = false;
        run.opened = [];
        refresh();
      });
    refresh();
  }
  function replay() {
    if (!scene || showing || mission.mode !== 'echo' || run.done) return;
    showing = true;
    run.message = 'راقب الترتيب';
    publish();
    const seq = mission.solutions?.[0] ?? [];
    seq.forEach((v, i) => {
      scene?.time.delayedCall(350 + i * 960, () => {
        const o = orbs.find((t) => t.item.label === v);
        if (!o || !scene) return;
        o.image.setScale(1.23);
        o.mark.setVisible(true).setText(String(i + 1));
        hooks.sound('tap');
        scene.time.delayedCall(710, () => {
          o.image.setScale(1);
          o.mark.setVisible(false);
        });
      });
    });
    scene.time.delayedCall(350 + seq.length * 960, () => {
      showing = false;
      run.message = 'الآن دورك. يمكنك مشاهدة الأضواء مرة أخرى.';
      publish();
    });
  }
  function move(dir: Direction) {
    if (paused) return;
    keys.add(dir);
    goal = queued = undefined;
    walk = undefined;
    if (stepMaze) {
      lastMove = scene?.time.now ?? 0;
      stepMaze(dir);
      return;
    }
    if (dir === 'up' && !swim && hero?.body?.blocked.down) hero.setVelocityY(-590);
  }
  function nearest() {
    if (!hero || paused) return;
    const h = hero;
    const o = orbs
      .filter((v) => v.image.visible)
      .sort(
        (a, b) =>
          Phaser.Math.Distance.Between(h.x, h.y, a.image.x, a.image.y) -
          Phaser.Math.Distance.Between(h.x, h.y, b.image.x, b.image.y),
      )[0];
    if (o) goal = o;
  }
  function buildMaze(s: Phaser.Scene) {
    const m = mission.maze;
    if (!m || !hero) return;
    const h = hero;
    const size = Math.floor(Math.min(width - 28, 440) / m.grid.length),
      left = (width - size * m.grid.length) / 2 + size / 2,
      top = 240 - (size * m.grid.length) / 2 + size / 2;
    let row = 0,
      col = 0;
    h.setDisplaySize(size * 0.91, size * 0.91);
    const place = () => h.setPosition(left + col * size, top + row * size);
    const visited = new Set<string>();
    stepMaze = (dir) => {
      if (run.done || paused) return;
      lastMove = s.time.now;
      const r = row + Number(dir === 'down') - Number(dir === 'up'),
        k = col + Number(dir === 'right') - Number(dir === 'left');
      const cell = m.grid[r]?.[k];
      if (!cell || cell === '#') return;
      const tileId = String([row, col]);
      if (!visited.has(tileId)) {
        visited.add(tileId);
        s.add.circle(h.x, h.y, 4, 0x16857b);
      }
      row = r;
      col = k;
      place();
      hooks.sound('tap');
      if (cell === m.correct) {
        run.success();
        burst(h.x, h.y);
        hooks.sound('correct');
      } else if (m.targets[cell]) run.wrong('تابع البحث عن الهدف');
      else run.message = '';
      publish();
    };
    m.grid.forEach((line, r) => {
      Array.from(line).forEach((cell, k) => {
        const x = left + k * size,
          y = top + r * size;
        if (cell === 'S') {
          row = r;
          col = k;
        }
        const tile = s.add
          .rectangle(x, y, size - 2, size - 2, cell === '#' ? 0x176358 : 0xffedbb)
          .setInteractive();
        if (cell === '#') {
          s.add.ellipse(x, y - 4, size * 0.87, size * 0.72, 0x30987b);
          s.add.ellipse(x - 5, y - 9, size * 0.42, size * 0.27, 0x77cf80);
        }
        tile.on('pointerdown', () => {
          if (Math.abs(row - r) + Math.abs(col - k) === 1)
            stepMaze?.(r < row ? 'up' : r > row ? 'down' : k < col ? 'left' : 'right');
        });
        const target = m.targets[cell];
        if (target)
          s.add
            .text(x, y, target.label, {
              fontFamily: 'Tajawal, sans-serif',
              fontSize: String(size * 0.23) + 'px',
              color: deep,
              fontStyle: 'bold',
            })
            .setOrigin(0.5);
      });
    });
    place();
    let startX = 0,
      startY = 0;
    s.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      startX = p.x;
      startY = p.y;
    });
    s.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!p.isDown) return;
      const dx = p.x - startX,
        dy = p.y - startY;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < size * 0.65) return;
      stepMaze?.(
        Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up',
      );
      startX = p.x;
      startY = p.y;
    });
  }
  const gap = small ? 156 : 143;
  const span = mission.maze
    ? width
    : mission.mode === 'echo'
      ? width
      : Math.max(width, 215 + mission.items.length * gap);
  function create(this: Phaser.Scene) {
    setup(this);
  }
  function setup(s: Phaser.Scene) {
    if (stopped) return;

    scene = s;
    try {
      for (const layer of [0, 1]) {
        const key = paint(s, 'land' + String(layer), 1024, 480, (c) => {
          landscape(c, id, layer);
        });
        s.add
          .tileSprite(0, 0, span + 1024, height, key)
          .setOrigin(0)
          .setScrollFactor(layer ? 0.54 : 0.16)
          .setDepth(-10 + layer);
      }
      if (!reduced)
        for (let i = 0; i < 32; i++) {
          const mote = s.add
            .circle((i * 137) % span, 40 + ((i * 73) % 320), 2 + (i % 4), 0xfff6b3, 0.65)
            .setDepth(-1);
          s.tweens.add({
            targets: mote,
            y: mote.y - 42,
            x: mote.x + 18,
            alpha: 0.1,
            yoyo: true,
            repeat: -1,
            duration: 2100 + i * 59,
          });
        }
      for (let i = 0; i < 6; i++)
        paint(s, 'hero' + String(i), 96, 100, (c) => {
          actor(c, kind, accent, i);
        });
      s.anims.create({
        key: 'stride',
        frames: Array.from({ length: 6 }, (_, i) => ({ key: 'hero' + String(i) })),
        frameRate: 12,
        repeat: -1,
      });
      hero = s.physics.add.sprite(66, 355, 'hero0').setDepth(6).setCollideWorldBounds(true);
      hero.body?.setSize(64, 88);
      hero.body?.setOffset(16, 12);
      s.physics.world.setBounds(0, 0, span, height);
      s.cameras.main.setBounds(0, 0, span, height);
      if (mission.maze) buildMaze(s);
      else {
        s.cameras.main.startFollow(hero, true, reduced ? 1 : 0.14, 1);
        if (!swim) {
          hero.setGravityY(1100);
          const floor = s.add.rectangle(span / 2, 446, span, 80, 0, 0);
          s.physics.add.existing(floor, true);
          s.physics.add.collider(hero, floor);
        }
        if (id === 'word-reading') {
          const mailbox = s.add.container(0, 0).setDepth(10).setScrollFactor(0);
          const g = s.add.graphics();
          g.fillStyle(0xa82844).fillRoundedRect(14, 9, 105, 78, 16);
          g.fillStyle(0xff7056).fillRoundedRect(14, 9, 105, 51, 16);
          g.fillStyle(0x402641).fillRoundedRect(24, 29, 85, 10, 5);
          const label = s.add
            .text(66, 68, 'البريد', { fontFamily: 'Tajawal', fontSize: '20px', color: '#ffffff' })
            .setOrigin(0.5);
          mailbox.add([g, label]);
          mailbox
            .setSize(124, 92)
            .setInteractive(
              new Phaser.Geom.Rectangle(62, 46, 124, 92),
              (shape: Phaser.Geom.Rectangle, x: number, y: number) =>
                Phaser.Geom.Rectangle.Contains(shape, x, y),
            );
          mailbox.on('pointerdown', () => {
            deliverLetter();
          });
        }
        decorate = scenery(s, id, mission, width, reduced);
        paint(s, 'cover', 160, 120, (c) => {
          c.fillStyle = id === 'word-scramble' ? '#a95d39' : '#185e4a';
          c.beginPath();
          c.ellipse(80, 72, 68, 42, 0, 0, 7);
          c.fill();
          for (let i = 0; i < 6; i++) {
            c.fillStyle =
              id === 'word-scramble'
                ? (['#ffbd69', '#dc8e52'][i % 2] ?? 'tan')
                : (['#71c35f', '#3aa06d'][i % 2] ?? 'green');
            c.beginPath();
            c.ellipse(30 + i * 19, 57 + (i % 2) * 15, 19, 38, (i - 2.5) * 0.23, 0, 7);
            c.fill();
          }
          c.fillStyle = '#fff';
          c.font = 'bold 38px sans-serif';
          c.textAlign = 'center';
          c.fillText('؟', 80, 83);
        });
        paint(s, 'shell', 160, 120, (c) => {
          token(c, id, '', true, false);
        });
        const cargo = s.add
          .text(0, 0, '', {
            fontFamily: 'Tajawal, sans-serif',
            fontSize: '22px',
            color: '#282040',
            backgroundColor: '#fff1af',
            padding: { x: 10, y: 6 },
          })
          .setOrigin(0.5)
          .setDepth(9)
          .setName('cargo');
        cargo.setVisible(false);
        mission.items.forEach((item, i) => {
          const echo = mission.mode === 'echo';
          const x = echo ? (width * (i + 0.5)) / mission.items.length : 166 + i * gap;
          const y = echo
            ? 172 + (i % 2) * 110
            : item.station
              ? 324
              : swim
                ? 135 + (i % 3) * 86
                : small
                  ? 304
                  : i % 2
                    ? 205
                    : 307;
          const key = paint(s, 'pick-' + item.id, 160, 120, (c) => {
            token(c, id, item.picture ? '' : item.label, false, !!item.station);
          });
          const image = s.add.image(x, y, key).setDepth(3).setInteractive({ useHandCursor: true });
          if (echo && width < 600) image.setScale(0.82);
          const mark = s.add
            .text(x + 36, y - 38, '', {
              fontSize: '23px',
              backgroundColor: '#184859',
              padding: { x: 7, y: 3 },
            })
            .setDepth(5);
          const orb = { item, image, x, y, mark };
          orbs.push(orb);
          if ((id === 'word-scramble' || id === 'spot-it') && mission.mode !== 'plan' && !small)
            covers.set(item.id, s.add.image(x, y, 'cover').setDepth(4));
          if (!swim && !small && !item.station && i % 2) {
            const ledge = s.add.rectangle(x, 278, 115, 16, 0x77433e).setStrokeStyle(4, 0xffcf72);
            s.physics.add.existing(ledge, true);
            const body = ledge.body as Phaser.Physics.Arcade.StaticBody;
            body.checkCollision.down = false;
            body.checkCollision.left = false;
            body.checkCollision.right = false;
            if (hero) s.physics.add.collider(hero, ledge);
          }
          image.on('pointerdown', () => {
            if (!showing) {
              drag = orb;
              goal = queued = undefined;
              walk = undefined;
            }
          });
        });
        s.input.on(
          'pointerdown',
          (p: Phaser.Input.Pointer, objects: Phaser.GameObjects.GameObject[]) => {
            if (!objects.length) {
              goal = queued = undefined;
              walk = p.worldX;
              ty = p.worldY;
            }
          },
        );
        s.input.on('pointermove', (p: Phaser.Input.Pointer) => {
          if (!p.isDown) return;
          if (land === 'sky' && mission.mode === 'hunt' && !drag) {
            const hit = orbs.find(
              (o) => o.image.visible && o.image.getBounds().contains(p.worldX, p.worldY),
            );
            if (hit) {
              goal = hit;
              walk = undefined;
            }
          }
          if (!drag || !['cargo', 'order', 'repair'].includes(mission.mode) || drag.item.station)
            return;
          ghost ??= s.add
            .image(p.worldX, p.worldY, drag.image.texture.key)
            .setAlpha(0.8)
            .setDepth(10);
          ghost.setPosition(p.worldX, p.worldY);
        });
        s.input.on('pointerup', (p: Phaser.Input.Pointer) => {
          if (drag) {
            if (mission.mode === 'echo' || (ghost && mission.mode !== 'cargo' && p.y < 145)) {
              interact(drag);
              goal = undefined;
            } else goal = drag;
            if (ghost && mission.mode === 'cargo')
              queued = orbs.find(
                (o) => o.item.station && o.image.getBounds().contains(p.worldX, p.worldY),
              );
          }
          drag = undefined;
          ghost?.destroy();
          ghost = undefined;
        });
        s.input.on('pointerupoutside', () => {
          drag = undefined;
          ghost?.destroy();
          ghost = undefined;
        });
        refresh();
        replay();
      }
      const pictures = Array.from(
        host.parentElement?.querySelectorAll<HTMLElement>('[data-picture]') ?? [],
      );
      if (pictures.length)
        s.events.on('postupdate', () => {
          const canvas = s.game.canvas.getBoundingClientRect(),
            parent = host.getBoundingClientRect(),
            scale = canvas.width / width;
          for (const node of pictures) {
            const orb = orbs[Number(node.dataset.picture)];
            if (!orb) continue;
            node.style.width = String(110 * scale) + 'px';
            node.style.height = String(86 * scale) + 'px';
            node.style.transform =
              'translate(' +
              String(
                canvas.left - parent.left + (orb.image.x - s.cameras.main.scrollX - 55) * scale,
              ) +
              'px,' +
              String(canvas.top - parent.top + (orb.image.y - 47) * scale) +
              'px)';
            node.style.visibility = 'visible';
          }
        });
      hooks.ready();
    } catch {
      hooks.fail();
    }
  }
  function update(time: number) {
    if (!hero || !scene || run.done || paused) {
      hero?.setVelocity(0);
      return;
    }
    if (stepMaze) {
      if (time - lastMove > 240) {
        const [dir] = keys;
        if (dir) stepMaze(dir);
        lastMove = time;
      }
      return;
    }
    for (const o of orbs) {
      if (!o.image.visible) continue;
      const t = time / 930 + o.x * 0.008;
      const amplitude = reduced || o.item.station ? 0 : land === 'sky' ? 47 : swim ? 20 : 6;
      o.image.y = o.y + Math.sin(t) * amplitude;
      o.image.x = o.x + (swim && !reduced ? Math.cos(t) * 14 : 0);
      o.mark.setPosition(o.image.x + 35, o.image.y - 39);
      const cover = covers.get(o.item.id);
      if (cover) {
        const concealed =
          !cleared.has(o.item.id) && (id === 'word-scramble' || Math.abs(hero.x - o.image.x) > 100);
        cover.setPosition(o.image.x, o.image.y).setVisible(concealed);
        o.image.setAlpha(concealed ? 0.01 : 1);
      }
    }
    if (!goal && keys.size && mission.mode === 'hunt' && land === 'sky') {
      const heroBounds = hero.getBounds();
      const caught = orbs.find(
        (o) =>
          o.image.visible &&
          o.item.group === 'yes' &&
          Phaser.Geom.Intersects.RectangleToRectangle(heroBounds, o.image.getBounds()),
      );
      if (caught) interact(caught);
    }
    const speed = small ? 235 : 310;
    let vx = Number(keys.has('right')) - Number(keys.has('left')),
      vy = Number(keys.has('down')) - Number(keys.has('up'));
    if (goal || walk !== undefined) {
      tx = goal?.image.x ?? walk ?? hero.x;
      ty = goal?.image.y ?? ty;
      const dx = tx - hero.x,
        dy = ty - hero.y;
      vx = Math.abs(dx) > 9 ? Math.sign(dx) : 0;
      vy = Math.abs(dy) > 9 ? Math.sign(dy) : 0;
      if (goal && !swim && hero.body?.blocked.down && dy < -76 && Math.abs(dx) < 105)
        hero.setVelocityY(-590);
      if (goal && Math.abs(dx) < 53 && Math.abs(dy) < (swim ? 60 : 92)) {
        const hit = goal;
        goal = queued;
        queued = undefined;
        interact(hit);
      } else if (!goal && vx === 0 && (!swim || vy === 0)) walk = undefined;
    }
    hero.setVelocityX(vx * speed);
    if (swim) hero.setVelocityY(vy * speed);
    if (vx) hero.setFlipX(vx < 0);
    if (!reduced && (vx || (swim && vy))) hero.play('stride', true);
    else {
      hero.stop();
      hero.setTexture('hero0');
    }
    const cargo = scene.children.getByName('cargo') as Phaser.GameObjects.Text;
    cargo.setVisible(!!run.held || !!letter);
    if (letter) cargo.setText(letter.item.label).setPosition(hero.x, hero.y - 64);
    if (run.held)
      cargo
        .setText(mission.items.find((o) => o.id === run.held)?.label ?? '')
        .setPosition(hero.x, hero.y - 64);
  }
  function deliverLetter() {
    if (!letter || paused) return;
    const chosen = letter;
    letter = undefined;
    interact(chosen, true);
  }
  const game = new Phaser.Game({
    type: Phaser.CANVAS,
    parent: host,
    width,
    height,
    backgroundColor: deep,
    transparent: false,
    banner: false,
    audio: { noAudio: true },
    input: { keyboard: false },
    physics: { default: 'arcade' },
    scene: { create, update },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    fps: { target: 60 },
  });
  return {
    move,
    release: (d: Direction) => keys.delete(d),
    releaseAll: () => {
      keys.clear();
    },
    deliver: deliverLetter,
    action: nearest,
    travel(fraction: number) {
      if (paused || mission.maze) return;
      goal = queued = undefined;
      walk = Math.max(0, Math.min(1, fraction)) * span;
      ty = hero?.y ?? 330;
    },
    replay,
    pause(value: boolean) {
      paused = value;
      keys.clear();
      if (scene) {
        if (value) scene.scene.pause();
        else scene.scene.resume();
      }
    },
    select(ids: readonly string[]) {
      selection = [...ids];
      refresh();
    },
    hint() {
      if (mission.mode === 'echo') {
        replay();
        return;
      }
      hint =
        mission.clue ??
        (mission.mode === 'pairs'
          ? 'افتح اثنتين وتذكّر موقع كل صورة'
          : mission.mode === 'cargo'
            ? 'المس الغرض ثم الدكان. تحرّك بالأسهم لرؤية بقية السوق.'
            : mission.mode === 'maze'
              ? 'اتبع الممرات الفاتحة. النقاط تبيّن طريقك.'
              : (mission.solutions?.[0]?.[run.points] ?? mission.story));
      publish();
    },
    destroy() {
      stopped = true;
      keys.clear();
      game.destroy(true);
      host.replaceChildren();
    },
  };
}
