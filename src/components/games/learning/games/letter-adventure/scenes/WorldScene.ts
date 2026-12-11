import Phaser from 'phaser';

import { buildWorldTextures } from '../art/textures';
import { PROP_LAYOUT, worldArt } from '../art/worlds';
import { letterName, type MissionSpec } from '../content';
import {
  doorPositions,
  GROUND_TOP,
  PHYSICS,
  placeLetters,
  platformsOf,
  START_X,
  VIEW_HEIGHT,
  VIEW_WIDTH,
  WORLD_WIDTH,
  type PlatformSpec,
} from '../layout';
import {
  addMetrics,
  EMPTY_METRICS,
  feedbackFor,
  hintText,
  MAX_HINT_LEVEL,
  MissionRun,
  type MissionMetrics,
} from '../mission';
import type { Bridge } from './bridge';

const FONT = '"Cairo Variable", Cairo, "Noto Sans Arabic", sans-serif';
const HERO_SCALE = 0.8;
const COYOTE_MS = 130;
const JUMP_BUFFER_MS = 160;
const TOUCH_COOLDOWN_MS = 1300;

interface LetterObject {
  letter: string;
  container: Phaser.GameObjects.Container;
  bubble: Phaser.GameObjects.Image;
  radius: number;
  active: boolean;
  coolUntil: number;
  bob: Phaser.Tweens.Tween | null;
}

interface DoorObject {
  x: number;
  label: string | null;
  image: Phaser.GameObjects.Image;
  lock: Phaser.GameObjects.Image | null;
  coolUntil: number;
}

interface Mover {
  object: Phaser.GameObjects.NineSlice;
  body: Phaser.Physics.Arcade.Body;
  spec: PlatformSpec;
  phase: number;
}

/**
 * One mission of «مغامرة الحروف» in one world: parallax background, platforms, the letters to
 * collect, the exit door(s) and the hero. The educational rules live in `MissionRun`; this scene
 * only turns them into play. Restarted (this.restart) for every mission and on «restart».
 */
export class WorldScene extends Phaser.Scene {
  private readonly bridge: Bridge;
  private run!: MissionRun;
  private spec!: MissionSpec;
  private ready = false;
  private buildToken = 0;
  private hero!: Phaser.Physics.Arcade.Sprite;
  private letters: LetterObject[] = [];
  private doors: DoorObject[] = [];
  private movers: Mover[] = [];
  private arrow: Phaser.GameObjects.Image | null = null;
  private arrowTarget: { x: number; y: number } | null = null;
  private sparks: Phaser.GameObjects.Particles.ParticleEmitter | null = null;
  private dust: Phaser.GameObjects.Particles.ParticleEmitter | null = null;
  private lastGround = 0;
  private jumpAt = -Infinity;
  private doubleJumpUsed = false;
  private wasAirborne = false;
  private fallSpeed = 0;
  private facing: 'left' | 'right' = 'left';
  private busy = false;
  private hintLevel = 0;
  private lockedNoteAt = 0;
  private glideTarget: { x: number; y: number; onArrive: () => void } | null = null;

  constructor(bridge: Bridge) {
    super({ key: 'world' });
    this.bridge = bridge;
  }

  init(data: { spec: MissionSpec }): void {
    this.spec = data.spec;
    this.run = new MissionRun(data.spec);
    this.ready = false;
    this.letters = [];
    this.doors = [];
    this.movers = [];
    this.arrow = null;
    this.arrowTarget = null;
    this.busy = false;
    this.hintLevel = 0;
    this.glideTarget = null;
    this.doubleJumpUsed = false;
    this.facing = 'left';
  }

  /** Leaving the game: any world still being drawn is not built. */
  abandon(): void {
    this.buildToken += 1;
    this.ready = false;
  }

  /** Measures of the attempt in progress (kept when the child restarts the mission). */
  measures(): MissionMetrics {
    return this.run.measures;
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#bde0fe');
    this.buildToken += 1;
    const token = this.buildToken;
    buildWorldTextures(this, this.spec.world)
      .then(() => {
        // A restart (or leaving the game) while the textures were drawn makes this build stale.
        if (token !== this.buildToken) return;
        this.build();
      })
      .catch((error: unknown) => {
        this.bridge.hooks.fail(error);
      });
  }

  // ───────────────────────────── building ─────────────────────────────

  private build(): void {
    const world = this.spec.world;
    this.physics.world.setBounds(0, -400, WORLD_WIDTH, VIEW_HEIGHT + 400);
    this.physics.world.gravity.y = PHYSICS.gravity;
    this.buildBackground(world);
    this.buildProps(world, true);
    const ground = this.buildGround(world);
    const platforms = this.buildPlatforms(world);
    this.buildTargetBoard();
    this.buildDoors();
    this.buildLetters();
    this.buildProps(world, false);
    this.buildHero(ground, platforms);
    this.buildEffects(world);
    this.buildPointer();

    const camera = this.cameras.main;
    camera.setBounds(0, 0, WORLD_WIDTH, VIEW_HEIGHT);
    camera.startFollow(this.hero, true, 0.09, 0.09);
    camera.setFollowOffset(170, 0);
    camera.centerOn(START_X - 300, VIEW_HEIGHT / 2);
    camera.fadeIn(this.bridge.reduced ? 0 : 450, 255, 250, 240);

    this.ready = true;
    this.publish();
    this.bridge.hooks.ready();
    this.bridge.hooks.feedback(
      'info',
      'ابدأ من هنا وتحرّك نحو اليسار ← الحروف تُقرأ من اليمين إلى اليسار.',
    );
    this.bridge.hooks.speak(this.spec.instruction);
    this.exposeDebug();
  }

  private buildBackground(world: MissionSpec['world']): void {
    this.add.image(0, 0, `sky-${world}`).setOrigin(0).setScrollFactor(0).setDepth(-30);
    const layers: [string, number, number][] = [
      [`far-${world}`, 0.15, -20],
      [`mid-${world}`, 0.45, -10],
    ];
    for (const [key, factor, depth] of layers) {
      const span = (WORLD_WIDTH - VIEW_WIDTH) * factor + VIEW_WIDTH;
      for (let x = 0; x < span + VIEW_WIDTH; x += VIEW_WIDTH) {
        this.add.image(x, 0, key).setOrigin(0).setScrollFactor(factor, 1).setDepth(depth);
      }
    }
  }

  private buildProps(world: MissionSpec['world'], behind: boolean): void {
    const sizes = new Map(worldArt(world).props.map((prop) => [prop.key, prop]));
    for (const placed of PROP_LAYOUT[world]) {
      if (placed.behind !== behind) continue;
      if (!sizes.has(placed.key)) continue;
      this.add
        .image(placed.x, GROUND_TOP + 6, `prop-${world}-${placed.key}`)
        .setOrigin(0.5, 1)
        .setDepth(behind ? -2 : 30)
        .setAlpha(behind ? 1 : 0.95);
    }
  }

  private buildGround(world: MissionSpec['world']): Phaser.GameObjects.Zone {
    this.add
      .tileSprite(0, GROUND_TOP - 6, WORLD_WIDTH, 96, `ground-${world}`)
      .setOrigin(0)
      .setDepth(5);
    const ground = this.add.zone(WORLD_WIDTH / 2, GROUND_TOP + 40, WORLD_WIDTH, 80);
    this.physics.add.existing(ground, true);
    return ground;
  }

  private buildPlatforms(world: MissionSpec['world']): Phaser.GameObjects.NineSlice[] {
    return platformsOf(world).map((spec, index) => {
      const slice = this.add
        .nineslice(
          spec.x,
          spec.top + 22,
          `platform-${world}`,
          undefined,
          spec.width,
          48,
          24,
          24,
          0,
          0,
        )
        .setDepth(6);
      this.physics.add.existing(slice, !spec.move);
      const body = slice.body as Phaser.Physics.Arcade.Body | Phaser.Physics.Arcade.StaticBody;
      body.checkCollision.down = false;
      body.checkCollision.left = false;
      body.checkCollision.right = false;
      if (spec.move && body instanceof Phaser.Physics.Arcade.Body) {
        body.setAllowGravity(false);
        body.setImmovable(true);
        body.friction.set(1, 0);
        this.movers.push({ object: slice, body, spec, phase: index });
      }
      return slice;
    });
  }

  private buildTargetBoard(): void {
    const x = WORLD_WIDTH - 470;
    const frame = this.add.graphics().setDepth(-1);
    frame.fillStyle(0x8d5a3b).fillRect(x - 8, GROUND_TOP - 200, 16, 200);
    frame.fillStyle(0xfff4e6).fillRoundedRect(x - 110, GROUND_TOP - 380, 220, 200, 22);
    frame.lineStyle(6, 0x2b2d42).strokeRoundedRect(x - 110, GROUND_TOP - 380, 220, 200, 22);
    frame.lineStyle(4, 0xffa94d).strokeRoundedRect(x - 98, GROUND_TOP - 368, 196, 176, 16);
    if (this.spec.hideWord) {
      this.add
        .text(x, GROUND_TOP - 280, '؟', {
          fontFamily: FONT,
          fontSize: '120px',
          fontStyle: '900',
          color: '#845ef7',
        })
        .setOrigin(0.5)
        .setDepth(0);
    } else {
      this.add
        .image(x, GROUND_TOP - 290, `pic-${this.spec.picture}`)
        .setDisplaySize(130, 130)
        .setDepth(0);
      this.add
        .text(x, GROUND_TOP - 208, this.spec.word, {
          fontFamily: FONT,
          fontSize: '34px',
          fontStyle: '800',
          color: '#2b2d42',
          rtl: true,
        })
        .setOrigin(0.5)
        .setDepth(0);
    }
  }

  private buildDoors(): void {
    const exit = this.spec.exit;
    const labels: (string | null)[] = exit ? [...exit.options] : [null];
    const positions = doorPositions(labels.length);
    this.doors = labels.map((label, i) => {
      const x = positions[i] ?? 260;
      const image = this.add
        .image(x, GROUND_TOP + 4, 'door-closed')
        .setOrigin(0.5, 1)
        .setDepth(3);
      const lock = this.add.image(x, GROUND_TOP - 150, 'lock').setDepth(4);
      this.tweens.add({
        targets: lock,
        angle: { from: -6, to: 6 },
        duration: 900,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      if (label) {
        this.add
          .image(x, GROUND_TOP - 238, 'sign')
          .setDepth(4)
          .setScale(0.82);
        this.add
          .text(x, GROUND_TOP - 268, label, {
            fontFamily: FONT,
            fontSize: '28px',
            fontStyle: '800',
            color: '#2b2d42',
            rtl: true,
          })
          .setOrigin(0.5)
          .setDepth(5);
      }
      return { x, label, image, lock, coolUntil: 0 };
    });
  }

  private buildLetters(): void {
    const placements = placeLetters(this.spec, this.bridge.options.random);
    const scale = this.spec.letterScale;
    this.letters = placements.map((placement) => {
      const bubble = this.add.image(0, 0, 'bubble').setScale(0.86 * scale);
      const text = this.add
        .text(0, -4, placement.letter, {
          fontFamily: FONT,
          fontSize: `${String(Math.round(62 * scale))}px`,
          fontStyle: '900',
          color: '#2b2d42',
          stroke: '#ffffff',
          strokeThickness: 6,
          padding: { top: 10, bottom: 10, left: 6, right: 6 },
        })
        .setOrigin(0.5);
      const container = this.add
        .container(placement.x, placement.y, [bubble, text])
        .setDepth(10)
        .setSize(110 * scale, 110 * scale);
      const bob = this.bridge.reduced
        ? null
        : this.tweens.add({
            targets: container,
            y: placement.y - 12,
            duration: 1100 + Math.round(this.bridge.options.random() * 500),
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
          });
      return {
        letter: placement.letter,
        container,
        bubble,
        radius: 46 * scale,
        active: true,
        coolUntil: 0,
        bob,
      };
    });
  }

  private buildHero(
    ground: Phaser.GameObjects.Zone,
    platforms: Phaser.GameObjects.NineSlice[],
  ): void {
    if (!this.anims.exists('hero-idle')) {
      this.anims.create({
        key: 'hero-idle',
        frames: [
          { key: 'hero', frame: 0 },
          { key: 'hero', frame: 0 },
          { key: 'hero', frame: 1 },
        ],
        frameRate: 2,
        repeat: -1,
      });
      this.anims.create({
        key: 'hero-walk',
        frames: [2, 3, 4, 5, 6, 7].map((frame) => ({ key: 'hero', frame })),
        frameRate: 12,
        repeat: -1,
      });
      this.anims.create({
        key: 'hero-jump',
        frames: [{ key: 'hero', frame: 8 }],
        frameRate: 1,
      });
      this.anims.create({
        key: 'hero-fall',
        frames: [{ key: 'hero', frame: 9 }],
        frameRate: 1,
      });
    }
    this.hero = this.physics.add
      .sprite(START_X, GROUND_TOP - 70, 'hero', 0)
      .setScale(HERO_SCALE)
      .setDepth(20);
    this.hero.setFlipX(true);
    const body = this.hero.body as Phaser.Physics.Arcade.Body;
    body.setSize(58, 124);
    body.setOffset(35, 34);
    body.setCollideWorldBounds(true);
    body.setMaxVelocityY(1100);
    this.physics.add.collider(this.hero, ground);
    for (const platform of platforms) this.physics.add.collider(this.hero, platform);
    this.hero.play('hero-idle');
  }

  private buildEffects(world: MissionSpec['world']): void {
    this.sparks = this.add
      .particles(0, 0, 'spark', {
        speed: { min: 140, max: 360 },
        angle: { min: 0, max: 360 },
        lifespan: 750,
        scale: { start: 0.9, end: 0 },
        rotate: { start: 0, end: 220 },
        tint: [0xffd43b, 0xffffff, 0x63e6be, 0xf783ac, 0x74c0fc],
        gravityY: 260,
        emitting: false,
      })
      .setDepth(40);
    this.dust = this.add
      .particles(0, 0, 'dot', {
        speed: { min: 40, max: 120 },
        angle: { min: 200, max: 340 },
        lifespan: 420,
        scale: { start: 0.55, end: 0 },
        alpha: { start: 0.7, end: 0 },
        tint: world === 'space' ? 0xd0bfff : 0xe9d8a6,
        emitting: false,
      })
      .setDepth(19);
    if (this.bridge.reduced) return;
    const ambient: Record<
      MissionSpec['world'],
      Phaser.Types.GameObjects.Particles.ParticleEmitterConfig
    > = {
      garden: {
        x: { min: 0, max: VIEW_WIDTH },
        y: -20,
        lifespan: 9000,
        speedY: { min: 30, max: 60 },
        speedX: { min: -40, max: 20 },
        rotate: { start: 0, end: 360 },
        scale: { min: 0.5, max: 0.9 },
        tint: [0xffc9de, 0xfff3bf, 0xffffff],
        alpha: 0.85,
        frequency: 600,
      },
      school: {
        x: { min: 0, max: VIEW_WIDTH },
        y: -20,
        lifespan: 9000,
        speedY: { min: 25, max: 45 },
        speedX: { min: -20, max: 20 },
        rotate: { start: 0, end: 200 },
        scale: { min: 0.3, max: 0.6 },
        tint: [0xff8787, 0x74c0fc, 0xffd43b, 0x8ce99a],
        alpha: 0.75,
        frequency: 700,
      },
      space: {
        x: { min: 0, max: VIEW_WIDTH },
        y: { min: 0, max: 520 },
        lifespan: 2200,
        speed: 0,
        scale: { start: 0, end: 0.7, ease: 'Sine.easeInOut' },
        alpha: { start: 1, end: 0 },
        tint: [0xffffff, 0xfff3bf, 0xa5d8ff],
        frequency: 160,
      },
    };
    this.add
      .particles(
        0,
        0,
        world === 'space' ? 'spark' : world === 'school' ? 'dot' : 'petal',
        ambient[world],
      )
      .setScrollFactor(0)
      .setDepth(35);
  }

  /** Tap or click a letter (or the open door): with movement assistance the hero glides there. */
  private buildPointer(): void {
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (!this.ready || this.busy) return;
      const target = this.letters.find(
        (item) =>
          item.active &&
          Phaser.Math.Distance.Between(
            pointer.worldX,
            pointer.worldY,
            item.container.x,
            item.container.y,
          ) <
            item.radius + 24,
      );
      if (target) {
        this.bridge.hooks.speak(letterName(target.letter));
        if (this.bridge.options.assist) {
          this.glideTarget = {
            x: target.container.x,
            y: target.container.y,
            onArrive: () => {
              this.touchLetter(target, true);
            },
          };
        }
        return;
      }
      const door = this.doors.find(
        (item) =>
          Math.abs(pointer.worldX - item.x) < 80 &&
          pointer.worldY > GROUND_TOP - 260 &&
          pointer.worldY < GROUND_TOP,
      );
      if (door && this.bridge.options.assist && this.run.wordComplete) {
        this.glideTarget = {
          x: door.x,
          y: GROUND_TOP - 70,
          onArrive: () => {
            this.enterDoor(door);
          },
        };
      }
    });
  }

  // ───────────────────────────── loop ─────────────────────────────

  override update(time: number, delta: number): void {
    if (!this.ready) return;
    this.updateMovers(time);
    if (this.glideTarget) {
      this.updateGlide(delta);
      return;
    }
    const body = this.hero.body as Phaser.Physics.Arcade.Body;
    const input = this.bridge.input;
    const onGround = body.blocked.down || body.touching.down;
    if (onGround) {
      this.lastGround = time;
      this.doubleJumpUsed = false;
    }
    if (this.busy) {
      body.setVelocityX(0);
    } else {
      const direction = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      body.setVelocityX(direction * PHYSICS.walkSpeed);
      if (direction !== 0) {
        this.facing = direction > 0 ? 'right' : 'left';
        this.hero.setFlipX(this.facing === 'left');
        this.cameras.main.followOffset.x = Phaser.Math.Linear(
          this.cameras.main.followOffset.x,
          this.facing === 'left' ? 170 : -170,
          0.04,
        );
      }
      // Jump buffer: a press shortly before landing still jumps.
      if (
        input.jumpAt > this.jumpAt &&
        time - input.jumpAt < JUMP_BUFFER_MS &&
        this.tryJump(time, onGround, body)
      ) {
        this.jumpAt = input.jumpAt;
      }
    }
    this.animate(onGround, body);
    this.checkLetters(time);
    this.checkDoors(time, onGround);
    this.updateArrow(time);
  }

  private tryJump(time: number, onGround: boolean, body: Phaser.Physics.Arcade.Body): boolean {
    const velocity = this.bridge.options.assist
      ? PHYSICS.assistedJumpVelocity
      : PHYSICS.jumpVelocity;
    if (onGround || time - this.lastGround < COYOTE_MS) {
      body.setVelocityY(-velocity);
      this.lastGround = -Infinity;
      this.bridge.hooks.sfx('jump');
      return true;
    }
    if (this.bridge.options.assist && !this.doubleJumpUsed && body.velocity.y > -200) {
      body.setVelocityY(-velocity * 0.85);
      this.doubleJumpUsed = true;
      this.dust?.explode(8, this.hero.x, this.hero.y + 50);
      this.bridge.hooks.sfx('jump');
      return true;
    }
    return false;
  }

  private animate(onGround: boolean, body: Phaser.Physics.Arcade.Body): void {
    if (!onGround) {
      this.wasAirborne = true;
      this.fallSpeed = Math.max(this.fallSpeed, body.velocity.y);
      this.hero.anims.play(body.velocity.y < 0 ? 'hero-jump' : 'hero-fall', true);
      return;
    }
    if (this.wasAirborne) {
      this.wasAirborne = false;
      if (this.fallSpeed > 250) {
        this.dust?.explode(10, this.hero.x, this.hero.y + 52);
        this.bridge.hooks.sfx('land');
        if (!this.bridge.reduced) {
          this.tweens.add({
            targets: this.hero,
            scaleY: HERO_SCALE * 0.86,
            scaleX: HERO_SCALE * 1.1,
            duration: 80,
            yoyo: true,
            ease: 'Quad.easeOut',
          });
        }
      }
      this.fallSpeed = 0;
    }
    this.hero.anims.play(Math.abs(body.velocity.x) > 10 ? 'hero-walk' : 'hero-idle', true);
  }

  private updateMovers(time: number): void {
    for (const mover of this.movers) {
      const move = mover.spec.move;
      if (!move) continue;
      const omega = move.speed / move.range;
      const velocity = Math.cos(time * 0.001 * omega + mover.phase) * move.range * omega;
      if (move.axis === 'x') mover.body.setVelocity(velocity, 0);
      else mover.body.setVelocity(0, velocity);
    }
  }

  private updateGlide(delta: number): void {
    const target = this.glideTarget;
    if (!target) return;
    const body = this.hero.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    const dx = target.x - this.hero.x;
    const dy = target.y - this.hero.y;
    const distance = Math.hypot(dx, dy);
    const step = (520 * delta) / 1000;
    if (distance <= step + 4) {
      this.hero.setPosition(target.x, target.y);
      body.setVelocity(0, 0);
      body.setAllowGravity(true);
      this.glideTarget = null;
      target.onArrive();
      return;
    }
    body.setVelocity((dx / distance) * 520, (dy / distance) * 520);
    if (Math.abs(dx) > 4) {
      this.facing = dx > 0 ? 'right' : 'left';
      this.hero.setFlipX(this.facing === 'left');
    }
    this.hero.anims.play('hero-jump', true);
    if (Math.random() < 0.4) this.sparks?.emitParticleAt(this.hero.x, this.hero.y + 30, 1);
  }

  // ───────────────────────────── letters ─────────────────────────────

  private checkLetters(time: number): void {
    if (this.busy) return;
    const heroY = this.hero.y + 6;
    for (const item of this.letters) {
      if (!item.active || time < item.coolUntil) continue;
      const near =
        Math.abs(item.container.x - this.hero.x) < item.radius + 26 &&
        Math.abs(item.container.y - heroY) < item.radius + 56;
      if (near) {
        this.touchLetter(item, false);
        return;
      }
    }
  }

  private touchLetter(item: LetterObject, gliding: boolean): void {
    if (!item.active) return;
    const outcome = this.run.collect(item.letter);
    if (outcome.kind === 'ignored') return;
    const text = feedbackFor(outcome, item.letter, this.bridge.options.mode);
    if (outcome.kind === 'correct') {
      this.collectLetter(item);
      this.hintLevel = 0;
      this.hideArrow();
      this.bridge.hooks.feedback('good', text);
      this.bridge.hooks.speak(letterName(item.letter));
      if (outcome.complete) this.completeWord();
    } else {
      item.coolUntil = this.time.now + TOUCH_COOLDOWN_MS;
      this.bridge.hooks.sfx('wrong');
      this.bridge.hooks.feedback('try', text);
      this.bridge.hooks.speak(`هذا حرف ${letterName(item.letter)}`);
      item.bubble.setTint(0xffc9c9);
      this.time.delayedCall(700, () => {
        item.bubble.clearTint();
      });
      this.tweens.add({
        targets: item.container,
        angle: { from: -14, to: 14 },
        duration: 70,
        yoyo: true,
        repeat: 3,
        onComplete: () => item.container.setAngle(0),
      });
      if (!gliding) {
        const body = this.hero.body as Phaser.Physics.Arcade.Body;
        const away = this.hero.x >= item.container.x ? 1 : -1;
        body.setVelocity(away * 220, -260);
      }
    }
    this.publish();
  }

  private collectLetter(item: LetterObject): void {
    item.active = false;
    item.bob?.stop();
    this.bridge.hooks.sfx('collect');
    this.sparks?.explode(this.bridge.reduced ? 6 : 22, item.container.x, item.container.y);
    const camera = this.cameras.main;
    this.tweens.add({
      targets: item.container,
      x: camera.scrollX + VIEW_WIDTH / 2,
      y: camera.scrollY - 40,
      scale: 0.4,
      alpha: 0,
      duration: this.bridge.reduced ? 150 : 520,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        item.container.setVisible(false);
      },
    });
  }

  private completeWord(): void {
    this.bridge.hooks.sfx('word');
    this.bridge.hooks.speak(this.spec.word);
    const word = this.add
      .text(this.hero.x, this.hero.y - 150, this.spec.word, {
        fontFamily: FONT,
        fontSize: '84px',
        fontStyle: '900',
        color: '#ff6b6b',
        stroke: '#ffffff',
        strokeThickness: 12,
        rtl: true,
        padding: { top: 16, bottom: 16, left: 12, right: 12 },
      })
      .setOrigin(0.5)
      .setDepth(45)
      .setScale(0.2);
    this.tweens.add({
      targets: word,
      scale: 1,
      duration: 420,
      ease: 'Back.easeOut',
    });
    this.tweens.add({
      targets: word,
      y: word.y - 40,
      alpha: 0,
      delay: 1700,
      duration: 600,
      onComplete: () => {
        word.destroy();
      },
    });
    if (!this.bridge.reduced) {
      for (let i = 0; i < 3; i += 1) {
        this.time.delayedCall(i * 180, () =>
          this.sparks?.explode(24, this.hero.x + (i - 1) * 90, this.hero.y - 140),
        );
      }
    }
    this.time.delayedCall(this.bridge.reduced ? 100 : 700, () => {
      this.unlockDoors();
    });
  }

  private unlockDoors(): void {
    this.bridge.hooks.sfx('door');
    for (const door of this.doors) {
      door.image.setTexture('door-open');
      const lock = door.lock;
      door.lock = null;
      if (lock) {
        this.tweens.killTweensOf(lock);
        this.tweens.add({
          targets: lock,
          y: lock.y - 80,
          alpha: 0,
          angle: 30,
          duration: 600,
          ease: 'Back.easeIn',
          onComplete: () => {
            lock.destroy();
          },
        });
      }
      this.sparks?.explode(this.bridge.reduced ? 6 : 20, door.x, GROUND_TOP - 120);
    }
    const exit = this.spec.exit;
    const message = exit ? exit.prompt : 'فُتح الباب! اذهب إليه لتكمل المغامرة.';
    this.bridge.hooks.feedback('good', message);
    this.bridge.hooks.speak(message);
    this.publish();
    if (!this.bridge.reduced) this.peekAt(this.doors[0]?.x ?? 260, 1100);
  }

  /** Short camera look at a point (door, hinted letter), then back to the hero. */
  private peekAt(x: number, hold: number): void {
    const camera = this.cameras.main;
    camera.stopFollow();
    camera.pan(
      x,
      VIEW_HEIGHT / 2,
      650,
      'Sine.easeInOut',
      true,
      (_cam: Phaser.Cameras.Scene2D.Camera, progress: number) => {
        if (progress < 1) return;
        this.time.delayedCall(hold, () => {
          camera.pan(
            this.hero.x - 170,
            VIEW_HEIGHT / 2,
            550,
            'Sine.easeInOut',
            true,
            (_c: Phaser.Cameras.Scene2D.Camera, back: number) => {
              if (back === 1) camera.startFollow(this.hero, true, 0.09, 0.09);
            },
          );
        });
      },
    );
  }

  // ───────────────────────────── doors ─────────────────────────────

  private checkDoors(time: number, onGround: boolean): void {
    if (this.busy || !onGround) return;
    for (const door of this.doors) {
      if (Math.abs(this.hero.x - door.x) > 44 || time < door.coolUntil) continue;
      if (!this.run.wordComplete) {
        if (time - this.lockedNoteAt > 3000) {
          this.lockedNoteAt = time;
          this.bridge.hooks.feedback('info', 'الباب مقفل. اجمع حروف الكلمة أولًا.');
          this.bridge.hooks.sfx('tap');
        }
        return;
      }
      this.enterDoor(door);
      return;
    }
  }

  private enterDoor(door: DoorObject): void {
    if (this.busy) return;
    const outcome = this.run.chooseDoor(door.label);
    if (outcome === 'locked') return;
    if (outcome === 'wrong') {
      door.coolUntil = this.time.now + 1600;
      this.bridge.hooks.sfx('wrong');
      const prompt = this.spec.exit?.prompt ?? '';
      const text =
        this.bridge.options.mode === 'training'
          ? `هذا باب «${door.label ?? ''}». ${prompt}`
          : 'ليس هذا الباب. اقرأ اللافتات مرة أخرى.';
      this.bridge.hooks.feedback('try', text);
      this.bridge.hooks.speak(`هذا باب ${door.label ?? ''}`);
      const body = this.hero.body as Phaser.Physics.Arcade.Body;
      body.setVelocity(this.hero.x > door.x ? 240 : -240, -280);
      this.publish();
      return;
    }
    this.busy = true;
    this.hideArrow();
    this.bridge.input.left = false;
    this.bridge.input.right = false;
    this.bridge.hooks.sfx('level');
    this.bridge.hooks.feedback('good', 'رائع! أنهيت المهمة.');
    const body = this.hero.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);
    body.setAllowGravity(false);
    this.sparks?.explode(this.bridge.reduced ? 8 : 30, door.x, GROUND_TOP - 120);
    this.tweens.add({
      targets: this.hero,
      x: door.x,
      y: GROUND_TOP - 90,
      scale: HERO_SCALE * 0.6,
      alpha: 0,
      duration: this.bridge.reduced ? 200 : 700,
      ease: 'Sine.easeIn',
    });
    const camera = this.cameras.main;
    camera.fadeOut(this.bridge.reduced ? 200 : 750, 255, 250, 240);
    camera.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      const total = addMetrics(this.bridge.carry, this.run.measures);
      this.bridge.carry = { ...EMPTY_METRICS };
      this.bridge.hooks.missionDone(total);
    });
  }

  // ───────────────────────────── hints ─────────────────────────────

  /** Progressive hint: 1 names the letter, 2 points to it, 3 brings it next to the hero. */
  hint(): void {
    if (!this.ready || this.busy || this.bridge.options.mode !== 'training') return;
    this.hintLevel = Math.min(this.hintLevel + 1, MAX_HINT_LEVEL);
    this.run.useHint();
    const expected = this.run.nextLetter;
    this.bridge.hooks.feedback('info', hintText(this.hintLevel, expected));
    this.bridge.hooks.speak(expected ? `الحرف التالي ${letterName(expected)}` : 'اذهب إلى الباب');
    if (!expected) {
      const correct =
        this.doors.find((door) => door.label === (this.spec.exit?.correct ?? null)) ??
        this.doors[0];
      if (correct && this.hintLevel >= 2) this.pointAt(correct.x, GROUND_TOP - 300);
      this.publish();
      return;
    }
    const target = this.nearestLetter(expected);
    if (target && this.hintLevel === 2) {
      this.pointAt(target.container.x, target.container.y - target.radius - 50);
      if (!this.bridge.reduced) this.peekAt(target.container.x, 700);
    }
    if (target && this.hintLevel >= 3) {
      target.bob?.stop();
      const side = this.facing === 'left' ? -1 : 1;
      const x = Phaser.Math.Clamp(this.hero.x + side * 150, 760, WORLD_WIDTH - 80);
      const y = GROUND_TOP - 78;
      this.tweens.add({
        targets: target.container,
        x,
        y,
        duration: this.bridge.reduced ? 100 : 900,
        ease: 'Sine.easeInOut',
        onComplete: () => {
          if (!this.bridge.reduced) {
            target.bob = this.tweens.add({
              targets: target.container,
              y: y - 10,
              duration: 1000,
              yoyo: true,
              repeat: -1,
              ease: 'Sine.easeInOut',
            });
          }
          this.pointAt(x, y - target.radius - 50);
        },
      });
    }
    this.publish();
  }

  private nearestLetter(letter: string): LetterObject | undefined {
    return this.letters
      .filter((item) => item.active && item.letter === letter)
      .sort(
        (a, b) => Math.abs(a.container.x - this.hero.x) - Math.abs(b.container.x - this.hero.x),
      )[0];
  }

  private pointAt(x: number, y: number): void {
    this.arrowTarget = { x, y };
    this.arrow ??= this.add.image(x, y, 'arrow').setDepth(42).setScale(0.8);
    this.arrow.setVisible(true);
  }

  private hideArrow(): void {
    this.arrowTarget = null;
    this.arrow?.setVisible(false);
  }

  private updateArrow(time: number): void {
    if (!this.arrow || !this.arrowTarget) return;
    const target = this.nearestLetter(this.run.nextLetter ?? '');
    const x = target ? target.container.x : this.arrowTarget.x;
    const y = target ? target.container.y - target.radius - 50 : this.arrowTarget.y;
    this.arrow.setPosition(x, y + Math.sin(time / 180) * 8);
  }

  // ───────────────────────────── bridge ─────────────────────────────

  private publish(): void {
    this.bridge.hooks.hud({
      slots: this.run.slots,
      next: this.run.nextLetter,
      wordComplete: this.run.wordComplete,
      doorOpen: this.run.wordComplete,
      hintLevel: this.hintLevel,
    });
  }

  private exposeDebug(): void {
    if (!import.meta.env.DEV) return;
    (window as unknown as { __letterAdventure?: unknown }).__letterAdventure = {
      state: () => {
        const body = this.hero.body as Phaser.Physics.Arcade.Body;
        return {
          ready: this.ready,
          world: this.spec.world,
          word: this.spec.word,
          kind: this.spec.kind,
          next: this.run.nextLetter,
          wordComplete: this.run.wordComplete,
          hero: {
            x: Math.round(this.hero.x),
            y: Math.round(this.hero.y),
            onGround: body.blocked.down || body.touching.down,
            vx: Math.round(body.velocity.x),
            vy: Math.round(body.velocity.y),
          },
          letters: this.letters.map((item) => ({
            letter: item.letter,
            x: Math.round(item.container.x),
            y: Math.round(item.container.y),
            active: item.active,
          })),
          doors: this.doors.map((door) => ({
            x: door.x,
            label: door.label,
            open: this.run.wordComplete,
          })),
          exit: this.spec.exit?.correct ?? null,
          canvases: document.querySelectorAll('[data-letter-adventure-host] > canvas').length,
          metrics: this.run.measures,
        };
      },
      teleport: (x: number, y: number) => {
        this.hero.setPosition(x, y);
        (this.hero.body as Phaser.Physics.Arcade.Body).setVelocity(0, 0);
      },
    };
  }
}
