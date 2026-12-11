import type Phaser from 'phaser';
import type { Mission } from './missions';

export function scenery(s: Phaser.Scene, id: string, m: Mission, width: number, reduced: boolean) {
  const train = id === 'sequence-train',
    bridge = id === 'missing-numbers',
    orbit = id === 'pattern-logic',
    story = id === 'story-sequence',
    dig = id === 'word-scramble';
  const slots: Phaser.GameObjects.Text[] = [];
  const fixed = s.add.container(0, 0).setDepth(7).setScrollFactor(0);
  const ink = '#202343';
  const words = (x: number, y: number, value: string, size = 23) =>
    s.add
      .text(x, y, value, {
        fontFamily: 'Tajawal, sans-serif',
        fontStyle: 'bold',
        fontSize: String(size) + 'px',
        color: ink,
        align: 'center',
      })
      .setOrigin(0.5);
  if (train) {
    const engine = s.add.graphics();
    engine.fillStyle(0x294766).fillRoundedRect(10, 12, 48, 53, 9).fillRect(67, 19, 10, 36);
    engine.fillStyle(0xf56844).fillRoundedRect(45, 33, 46, 31, 9).fillRoundedRect(5, 8, 58, 10, 5);
    engine.fillStyle(0xffe4a3).fillRoundedRect(18, 25, 30, 23, 5);
    for (const x of [28, 71]) {
      engine.fillStyle(0x27344e).fillCircle(x, 67, 12);
      engine.fillStyle(0xffc65a).fillCircle(x, 67, 6);
    }
    fixed.add(engine);
    fixed.y = 9;
    for (let i = 0; i < m.goal; i++) {
      const w = Math.min(100, (width - 110) / m.goal),
        x = 103 + (m.goal - i - 0.5) * w;
      const car = s.add.graphics();
      car.fillStyle(0x873d34).fillRoundedRect(x - w / 2, 20, w - 3, 45, 9);
      car.fillStyle(0xffedb4).fillRoundedRect(x - w / 2 + 3, 23, w - 9, 36, 6);
      for (const k of [-1, 1]) car.fillStyle(0x283142).fillCircle(x + k * w * 0.26, 67, 7);
      const text = words(x, 42, String(i + 1), 17);
      slots.push(text);
      fixed.add([car, text]);
    }
  }
  if (bridge || orbit) {
    const rows = m.pattern ?? [],
      cols = rows[0]?.length ?? 1,
      w = Math.min(68, (width - 38) / cols);
    rows.forEach((row, r) => {
      row.forEach((value, i) => {
        const x = width / 2 + (i - (cols - 1) / 2) * w,
          y = 29 + r * 44;
        const base = s.add
          .rectangle(x, y, w - 4, 40, value ? 0xffe3a2 : 0x1a2944)
          .setStrokeStyle(3, value ? 0x894e39 : 0xffcf50);
        const text = words(x, y, value ?? '?', 22);
        if (!value) {
          text.setColor('#fff');
          slots.push(text);
        }
        fixed.add([base, text]);
      });
    });
  }
  if (story || dig || id === 'sentence-builder') {
    fixed.add(
      s.add.rectangle(width / 2, 36, width - 30, 56, 0x302542, 0.94).setStrokeStyle(3, 0xffc76b),
    );
    const line = words(
      width / 2,
      36,
      story ? 'بداية الحكاية' : dig ? 'حروف الكنز' : 'رسالتك',
      22,
    ).setColor('#fff5cb');
    fixed.add(line);
    slots.push(line);
  }
  return (order: string[], last: string, done: boolean) => {
    if (train) {
      order.forEach((v, i) => {
        const t = slots[i];
        if (t) {
          t.setText(v);
          t.setScale(Math.min(1, ((width - 110) / m.goal - 10) / Math.max(1, t.width)));
        }
      });
      if (done && !reduced)
        s.tweens.add({ targets: fixed, x: width, duration: 820, ease: 'Quad.in' });
    } else if (bridge || orbit) slots[0]?.setText(last).setColor('#96ffbd');
    else if (slots[0]) {
      const t = slots[0];
      t.setText(story ? last : order.join(dig ? '' : ' '));
      t.setScale(Math.min(1, (width - 60) / Math.max(1, t.width)));
    }
  };
}
