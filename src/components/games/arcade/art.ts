type C = CanvasRenderingContext2D;
type Theme = [string, string, string, string, string, string];
const themes: Record<string, Theme> = {
  'memory-pairs': ['night', 'owl', '#342064', '#bb82d8', '#57419b', '#ffbb46'],
  'memory-match': ['sea', 'seal', '#127abe', '#8bf7e2', '#154c88', '#eac0fe'],
  'sort-and-match': ['market', 'bear', '#63c6dc', '#ffe4a0', '#ac634a', '#ff9853'],
  'target-catch': ['sky', 'bird', '#399fde', '#ffecad', '#4796ae', '#ffd04b'],
  'sequence-train': ['rail', 'panda', '#64c5e9', '#ffdf9b', '#b46048', '#ff7068'],
  'learning-maze': ['reef', 'turtle', '#197ba3', '#58daca', '#176379', '#97df71'],
  'word-reading': ['forest', 'fox', '#70cbd2', '#fff4ab', '#1e8166', '#ff9442'],
  'missing-numbers': ['bridge', 'goat', '#ff9a72', '#ffedb0', '#a35844', '#ffca78'],
  'sentence-builder': ['post', 'bird', '#659fea', '#ffd3bb', '#426ca6', '#ff858d'],
  'pattern-logic': ['orbit', 'bot', '#16194f', '#764697', '#302861', '#76e8eb'],
  'color-memory': ['aurora', 'cat', '#192653', '#199b98', '#26346d', '#ffb3d7'],
  'listen-choose': ['sea', 'whale', '#2056a0', '#38d5da', '#29417c', '#74c9ff'],
  'balloon-pop': ['sky', 'bee', '#7d88e1', '#ffcf99', '#a6578b', '#ffe464'],
  'word-scramble': ['dig', 'rabbit', '#d68e70', '#ffe09a', '#855140', '#e6bfa7'],
  'story-sequence': ['theatre', 'deer', '#804981', '#ffc584', '#622d55', '#efac62'],
  'spot-it': ['jungle', 'frog', '#2f9eac', '#f5e994', '#175b4e', '#a9ec55'],
  'letter-hunt': ['forest', 'rabbit', '#52bfcc', '#fff3a1', '#26664d', '#ffbe98'],
  'number-match': ['reef', 'seal', '#19779d', '#79eee4', '#205580', '#ffcc56'],
  'memory-sequence': ['rail', 'bot', '#594ca0', '#f5b7c8', '#493779', '#93e5ff'],
  'focus-challenge': ['orbit', 'owl', '#15164c', '#765bad', '#352477', '#ffa25a'],
};
export function theme(id: string): Theme {
  return themes[id] ?? ['forest', 'fox', '#67cddf', '#fff2b3', '#157259', '#ff9550'];
}
function oval(c: C, x: number, y: number, w: number, h: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
  c.fill();
}
function box(c: C, x: number, y: number, w: number, h: number, r: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}
function path(c: C, d: string, color: string) {
  c.fillStyle = color;
  c.fill(new Path2D(d));
}
const ink = '#222442',
  cream = '#fff3cf';
export function actor(c: C, kind: string, color: string, frame: number) {
  c.save();
  const stride = Math.sin((frame * Math.PI) / 3);
  c.translate(0, -Math.abs(stride) * 4);
  if (kind === 'whale' || kind === 'seal')
    path(c, 'M32 75 Q2 80 4 50 Q16 48 20 61 Q26 45 33 51 Q34 65 28 70Z', color);
  if (kind === 'turtle') oval(c, 36, 71, 28, 23, '#128569');
  if (kind === 'deer' || kind === 'goat')
    path(c, 'M30 35 14 6 24 14 25 1 39 28 M67 35 81 6 71 14 70 1 57 28', '#754934');
  if (kind === 'rabbit') {
    oval(c, 31, 24, 10, 22, color);
    oval(c, 65, 24, 10, 22, color);
    oval(c, 31, 21, 5, 14, '#ff908e');
    oval(c, 65, 21, 5, 14, '#ff908e');
  }
  if (['cat', 'fox', 'owl'].includes(kind)) path(c, 'M16 48 13 10 46 32 81 10 79 48Z', color);
  if (['panda', 'bear', 'dog', 'lion'].includes(kind))
    for (const x of [21, 75])
      oval(c, x, 31, 15, kind === 'dog' ? 23 : 14, kind === 'panda' ? ink : '#955e47');
  if (kind === 'lion') oval(c, 48, 48, 46, 43, '#da6c29');
  if (kind === 'bot' || kind === 'bee') {
    box(c, 45, 12, 6, 21, 3, ink);
    oval(c, 48, 12, 7, 7, '#ff7880');
  }
  for (const side of [-1, 1]) {
    oval(c, 48 + side * 13 + side * stride * 9, 89 - Math.max(0, side * stride) * 7, 11, 6, ink);
    oval(
      c,
      48 + side * 28,
      70 + side * stride * 8,
      10,
      kind === 'bird' || kind === 'bee' ? 18 : 9,
      kind === 'bee' ? cream : color,
    );
  }
  box(c, 24, 53, 48, 35, 18, color);
  oval(c, 48, 75, 15, 12, cream);
  path(c, 'M21 59H76L66 75 49 70 26 80Z', '#ee5354');
  box(c, 14, 24, 68, 44, kind === 'bot' ? 11 : 23, color);
  if (kind === 'frog') for (const x of [31, 65]) oval(c, x, 31, 14, 13, color);
  if (kind === 'bot') box(c, 20, 33, 56, 26, 9, ink);
  for (const x of [34, 62]) {
    if (kind === 'owl' || kind === 'panda') oval(c, x, 46, 14, 14, kind === 'owl' ? cream : ink);
    oval(c, x, 46, 5, 6, kind === 'bot' || kind === 'panda' ? '#93ffff' : ink);
    oval(c, x + 1, 44, 1.7, 2, 'white');
    oval(c, x + (x < 48 ? -7 : 7), 55, 5, 2.5, '#ff897c');
  }
  if (kind === 'bird' || kind === 'owl') path(c, 'M39 52 48 47 58 52 48 60Z', '#ffad32');
  else {
    oval(c, 48, 54, 4, 2.8, ink);
    path(c, 'M41 57Q48 63 55 57Q49 68 41 57', ink);
  }
  c.restore();
}

export function landscape(c: C, id: string, layer: number) {
  const [land, , sky, light, deep, accent] = theme(id);
  const ocean = ['sea', 'reef'].includes(land),
    space = ['night', 'orbit', 'aurora'].includes(land);
  if (layer === 0) {
    const g = c.createLinearGradient(0, 0, 0, 480);
    g.addColorStop(0, sky);
    g.addColorStop(1, light);
    c.fillStyle = g;
    c.fillRect(0, 0, 1024, 480);
    if (space) {
      for (let i = 0; i < 126; i++)
        oval(c, (i * 313) % 1024, (i * 71) % 365, (i % 3) + 1, (i % 3) + 1, '#fff9dbad');
    }
    if (ocean) {
      for (let i = 0; i < 7; i++) {
        c.save();
        c.translate(i * 195, 0);
        path(c, 'M0 0H54L-120 410H-244Z', '#d7ffff18');
        c.restore();
      }
    } else {
      oval(c, 761, 96, 80, 80, '#fffbc32b');
      oval(c, 761, 96, 58, 58, space ? '#f2d8ff' : '#fff5be');
      if (space) oval(c, 779, 83, 49, 49, sky);
    }
    for (let i = 0; i < 9; i++) {
      const x = i * 141 - 50,
        y = 80 + ((i * 79) % 155);
      if (!space && !ocean) {
        oval(c, x, y, 66, 15, '#ffffff77');
        oval(c, x + 10, y - 10, 32, 25, '#ffffff77');
      }
      oval(c, x, 448, 190, 90 + ((i * 67) % 155), deep + '55');
    }
    return;
  }
  for (let i = 0; i < 9; i++) {
    c.save();
    c.translate(i * 133 - 16, 382 + ((i * 29) % 53));
    const s = 0.65 + ((i * 13) % 7) / 11;
    c.scale(s, s);
    if (ocean) {
      path(
        c,
        'M-23 0Q-61 -66 -39 -141Q-29 -71 -14 -69Q-19 -164 4 -184Q18 -98 10 -65L47 -121Q50 -38 17 0Z',
        deep,
      );
      for (let j = 0; j < 5; j++) oval(c, 27 + j * 5, -95 - j * 22, 4 + j, 4 + j, '#d2ffff65');
      path(
        c,
        'M-8 0V-61L-29 -81 -26 -99 -9 -78 0 -107 9 -107 8 -53 28 -75 31 -58 10 -28 10 0Z',
        '#ff8976',
      );
    } else if (space) {
      path(c, 'M-54 0 -28 -83 -7 -44 12 -122 43 -59 55 0Z', deep);
      path(c, 'M12 -122 7 -45 43 -59Z', accent + '66');
      oval(c, 0, -202, 24, 24, accent + '99');
      c.rotate(-0.22);
      oval(c, 44, -196, 42, 5, '#ffefbc99');
    } else if (['forest', 'jungle'].includes(land)) {
      path(c, 'M-32 0Q-8 -99 -24 -203H25Q9 -86 39 0Z', '#57444a');
      for (const [x, y] of [
        [-40, -195],
        [39, -201],
        [0, -248],
      ] as const) {
        oval(c, x, y, 76, 68, deep);
        oval(c, x, y - 22, 66, 52, '#3fa66b');
        oval(c, x - 12, y - 42, 40, 24, '#8eca5a');
        oval(c, x + 25, y, 9, 10, '#ffba44');
      }
      path(c, 'M-68 0Q-108 -90 -15 -37Q12 -102 52 -73L71 0Z', '#279566');
    } else if (['market', 'post', 'theatre'].includes(land)) {
      box(c, -59, -201, 118, 212, 14, i % 2 ? '#efb577' : '#ef916c');
      box(c, -36, -125, 72, 125, 18, deep);
      for (let j = 0; j < 6; j++)
        box(
          c,
          -66 + j * 22,
          -182,
          23,
          38,
          9,
          j % 2 ? cream : land === 'theatre' ? '#982e60' : '#d94b52',
        );
      box(c, -46, -38, 94, 30, 6, '#9d533f');
      for (let j = 0; j < 5; j++) oval(c, -32 + j * 16, -44, 10, 12, j % 2 ? '#ffbd36' : '#8eca55');
    } else if (land === 'sky') {
      oval(c, 0, -32, 113, 38, '#fff4e2');
      oval(c, 16, -68, 59, 54, '#fff4e2');
      oval(c, -47, -51, 40, 36, '#fff4e2');
    } else {
      path(c, 'M-80 0 -49 -160 -22 -164 -12 -210 28 -210 35 -112 65 -92 91 0Z', deep);
      path(c, 'M-49 -160 -22 -164 -12 -210 28 -210 7 -193 -3 -118 -64 -83Z', '#ffd39c77');
      box(c, -10, -93, 20, 98, 10, '#308470');
      box(c, -29, -69, 22, 15, 7, '#308470');
      box(c, -31, -91, 13, 37, 6, '#308470');
    }
    c.restore();
  }
  box(c, 0, 409, 1024, 71, 0, deep);
  box(c, 0, 406, 1024, 12, 0, ocean ? '#ffdc92' : space ? '#9481e4' : '#95d858');
  for (let i = 0; i < 54; i++)
    oval(c, (i * 89) % 1024, 430 + ((i * 23) % 48), 4 + (i % 7), 3, '#fff4b635');
  if (land === 'rail' || land === 'bridge') {
    for (let i = 0; i < 40; i++) box(c, i * 27, 410, 17, 25, 3, '#854939');
    box(c, 0, 412, 1024, 5, 0, cream);
    box(c, 0, 427, 1024, 5, 0, cream);
  }
}

const animals: Record<string, [string, string]> = {
  دجاجة: ['bird', '#f5c982'],
  حصان: ['goat', '#bf7854'],
  فيل: ['seal', '#8ca7c4'],
  قطة: ['cat', '#ffba61'],
  كلب: ['dog', '#d49666'],
  بقرة: ['panda', '#fff6de'],
  أرنب: ['rabbit', '#ffcfcd'],
  بطة: ['bird', '#ffdf52'],
  دب: ['bear', '#b88258'],
  أسد: ['lion', '#ffcb55'],
  ضفدع: ['frog', '#7ed96a'],
  باندا: ['panda', '#fff'],
  حوت: ['whale', '#83ccff'],
  سلحفاة: ['turtle', '#8bd06c'],
};
export function token(c: C, id: string, label: string, hidden: boolean, station: boolean) {
  const [land, , , , deep, accent] = theme(id);
  const colors: Record<string, string> = {
    '●': '#e14b55',
    '■': '#4385d9',
    '▲': '#38905d',
    '★': '#e9b42e',
  };
  const tint = colors[label.charAt(0)] ?? accent;
  if (station) {
    box(c, 4, 14, 152, 95, 18, deep);
    for (let i = 0; i < 6; i++) box(c, 4 + i * 25, 5, 26, 31, 7, i % 2 ? cream : '#f36e57');
    box(c, 14, 37, 132, 55, 7, cream);
  } else if (land === 'rail' || land === 'post') {
    box(c, 9, 17, 142, 77, 14, deep);
    box(c, 15, 21, 130, 63, 12, cream);
    for (const x of [34, 126]) {
      oval(c, x, 97, 13, 13, ink);
      oval(c, x, 97, 6, 6, accent);
    }
  } else if (land === 'sky') {
    path(c, 'M80 95Q60 105 79 119L83 118Q67 105 85 95Z', ink);
    oval(c, 80, 49, 56, 48, tint);
    oval(c, 80, 49, 48, 38, cream);
    oval(c, 51, 20, 12, 4, 'white');
  } else if (land === 'dig' || land === 'orbit' || land === 'aurora') {
    path(c, 'M9 45 36 7H124L151 45 80 112Z', tint);
    path(c, 'M9 45H151L80 112Z', deep);
    box(c, 21, 25, 118, 51, 18, cream);
  } else {
    oval(c, 80, 60, 59, 53, deep);
    oval(c, 80, 54, 57, 50, tint);
    oval(c, 80, 53, 50, 43, cream);
    oval(c, 52, 18, 12, 4, 'white');
  }
  if (hidden) {
    c.fillStyle = deep;
    c.font = 'bold 52px sans-serif';
    c.textAlign = 'center';
    c.fillText('؟', 80, 73);
    return;
  }
  const animal = animals[label];
  const drawn = animal ? true : illustration(c, label);
  if (animal) {
    c.save();
    c.translate(49, 11);
    c.scale(0.64, 0.64);
    actor(c, animal[0], animal[1], 0);
    c.restore();
  }
  c.fillStyle = ink;
  c.direction = 'rtl';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = 'bold ' + String(label.length > 10 ? 20 : drawn ? 19 : 30) + 'px Tajawal, sans-serif';
  if (label.length > 11 && label.includes(' ')) {
    const parts = label.split(' '),
      mid = Math.ceil(parts.length / 2);
    c.fillText(parts.slice(0, mid).join(' '), 80, 43, 111);
    c.fillText(parts.slice(mid).join(' '), 80, 65, 111);
  } else c.fillText(label, 80, drawn ? 86 : 56, station || land === 'rail' ? 123 : 97);
}
function illustration(c: C, label: string) {
  c.save();
  c.translate(80, 49);
  const finish = () => {
    c.restore();
    return true;
  };
  switch (label) {
    case 'تفاحة':
    case 'برتقالة':
      oval(c, 0, 3, 24, 23, label === 'تفاحة' ? '#ed474c' : '#f89523');
      path(c, 'M-1 -15Q-6 -36 19 -29Q13 -15 -1 -15', '#23855d');
      oval(c, -10, -6, 5, 4, '#ffffffaa');
      return finish();
    case 'عنب':
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3 - i; j++)
          oval(c, (j - 1 + i / 2) * 16, i * 14 - 13, 10, 10, i % 2 ? '#7740ab' : '#a35bd3');
      path(c, 'M0 -18Q0 -38 21 -27L0 -18', '#389454');
      return finish();
    case 'موزة':
      path(c, 'M-28 -6Q12 25 17 -26L26 -24Q33 22 2 24Q-23 26 -28 -6', '#ffb90f');
      path(c, 'M-23 1Q10 26 22 -18Q16 39 -23 1', '#ffeb65');
      return finish();
    case 'سمكة':
      path(c, 'M-12 0 -33 -17V17Z', '#ef713f');
      oval(c, 4, 0, 23, 17, '#ff903e');
      box(c, -4, -16, 6, 32, 3, cream);
      oval(c, 16, -3, 3, 3, ink);
      return finish();
    case 'سيارة':
    case 'حافلة':
      box(c, -29, -10, 58, 27, 8, '#ea594d');
      box(c, -19, -22, 38, 19, 7, '#ea594d');
      box(c, -14, -18, 28, 11, 4, '#93ecff');
      for (const x of [-16, 16]) {
        oval(c, x, 16, 8, 8, ink);
        oval(c, x, 16, 3, 3, cream);
      }
      return finish();
    case 'طائرة':
      path(
        c,
        'M-32 -14 -21 -14 -11 -5 -2 -5 -12 -26 0 -26 15 -6Q45 0 15 6L0 26H-12L-2 5H-14L-24 14H-32L-26 0Z',
        '#277dac',
      );
      return finish();
    case 'سفينة':
      path(c, 'M-32 7H32L16 23H-16Z', '#246998');
      path(c, 'M-3 3V-28L23 3Z', '#e55943');
      path(c, 'M-7 3V-20L-24 3Z', '#ffb62e');
      return finish();
    case 'دراجة':
      for (const x of [-20, 20]) {
        oval(c, x, 10, 12, 12, ink);
        oval(c, x, 10, 9, 9, cream);
      }
      path(c, 'M-23 11 -10 -12H15L23 11H18L12 -8H-7L-16 7H0L12 -9 15 -6 2 11Z', '#d94a46');
      return finish();
    case 'شمس':
      for (let i = 0; i < 12; i++) {
        c.rotate(Math.PI / 6);
        box(c, -2, -31, 4, 8, 2, '#ef9124');
      }
      oval(c, 0, 0, 19, 19, '#ffbd24');
      return finish();
    case 'قمر':
      path(c, 'M8 -27A27 27 0 1 0 26 15Q-12 14 8 -27', '#e69b24');
      return finish();
    case 'نجمة':
      path(c, 'M0 -29 10 -10 31 -7 15 8 18 29 0 18 -19 29 -15 8 -31 -7 -10 -10Z', '#ffae19');
      return finish();
    case 'غيمة':
      oval(c, 0, 6, 31, 14, '#75b9e2');
      oval(c, 3, -4, 16, 16, '#75b9e2');
      return finish();
    case 'كرة':
      oval(c, 0, 0, 25, 25, '#3a8fc0');
      path(c, 'M0 -24Q-21 0 0 24Q-7 0 0 -24M-24 0Q0 -14 24 0Q0 -6 -24 0', cream);
      return finish();
    case 'ساعة':
      oval(c, 0, 0, 25, 25, '#db5352');
      oval(c, 0, 0, 20, 20, 'white');
      path(c, 'M-2 -15H2V0L12 5 10 9 -2 3Z', ink);
      return finish();
    case 'كتاب':
      box(c, -27, -19, 54, 40, 5, '#31799c');
      box(c, -23, -16, 21, 31, 3, 'white');
      box(c, 2, -16, 21, 31, 3, 'white');
      return finish();
    case 'قلم':
      c.rotate(0.7);
      box(c, -7, -24, 14, 42, 3, '#ef9321');
      path(c, 'M-7 18H7L0 31Z', ink);
      return finish();
    case 'فراشة':
      for (const x of [-14, 14]) {
        oval(c, x, -9, 15, 17, '#b05ad7');
        oval(c, x, 13, 12, 12, '#ff8966');
      }
      box(c, -3, -17, 6, 40, 3, ink);
      return finish();
    case 'قبعة':
      oval(c, 0, 0, 23, 19, '#356aa3');
      box(c, -26, 4, 56, 9, 4, '#164978');
      return finish();
    case 'جورب':
      box(c, -4, -24, 20, 43, 5, '#c34e83');
      box(c, -22, 6, 38, 18, 9, '#c34e83');
      box(c, -6, -24, 24, 8, 3, '#efb855');
      return finish();
    case 'دائرة':
      oval(c, 0, 0, 23, 23, '#3479ad');
      return finish();
    case 'مربع':
      box(c, -21, -21, 42, 42, 1, '#3479ad');
      return finish();
    default:
      c.restore();
      return false;
  }
}
