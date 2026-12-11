import type { Difficulty } from '@/components/games/real/types';
import type { ArtId } from '../kit/art';

export interface SceneThing {
  id: string;
  art: ArtId;
  name: string;
}

export type Mission =
  /** Select every thing the text mentions (and only those). */
  | { kind: 'pick'; prompt: string; things: readonly SceneThing[]; answer: readonly string[] }
  /** Drag one thing onto the right place in the scene. */
  | {
      kind: 'place';
      prompt: string;
      thing: SceneThing;
      places: readonly SceneThing[];
      answer: string;
    }
  /** Order events of the story. */
  | { kind: 'order'; prompt: string; events: readonly string[] }
  /** Tap the sentence of the text that answers the question. */
  | { kind: 'highlight'; prompt: string; answer: number };

export interface ReadingText {
  id: string;
  title: string;
  /** Sentences of the passage (shown as one paragraph; `highlight` points into this list). */
  sentences: readonly string[];
  missions: readonly Mission[];
}

const t = (id: string, art: ArtId, name: string): SceneThing => ({ id, art, name });

/** Reading adventures: a short story with missions in its own scene. */
export const ADVENTURES: Record<Difficulty, readonly ReadingText[]> = {
  easy: [],
  medium: [
    {
      id: 'salma-bag',
      title: 'حقيبةُ سلمى',
      sentences: [
        'استيقظَتْ سلمى مبكّرًا.',
        'وضعَتْ في حقيبتِها كتابًا وقلمًا ومسطرةً.',
        'ثمّ شربَتْ كوبَ حليبٍ وخرجَتْ إلى المدرسةِ.',
      ],
      missions: [
        {
          kind: 'pick',
          prompt: 'ما الأشياء التي وضعَتْها سلمى في حقيبتها؟',
          things: [
            t('book', 'book', 'كتاب'),
            t('pen', 'pen', 'قلم'),
            t('ball', 'ball', 'كرة'),
            t('ruler', 'ruler', 'مسطرة'),
            t('phone', 'phone', 'هاتف'),
          ],
          answer: ['book', 'pen', 'ruler'],
        },
        {
          kind: 'place',
          prompt: 'ماذا شربت سلمى؟ ضعه على الطاولة.',
          thing: t('cup', 'cup', 'كوب الحليب'),
          places: [
            t('table', 'table', 'الطاولة'),
            t('bed', 'bed', 'السرير'),
            t('bag', 'bag', 'الحقيبة'),
          ],
          answer: 'table',
        },
        {
          kind: 'order',
          prompt: 'رتّب ما فعلته سلمى.',
          events: ['استيقظت مبكرًا', 'وضعت أدواتها في الحقيبة', 'شربت الحليب', 'خرجت إلى المدرسة'],
        },
      ],
    },
    {
      id: 'omar-kitchen',
      title: 'عمرُ في المطبخِ',
      sentences: [
        'ساعدَ عمرُ أمَّه في المطبخِ.',
        'غسلَ التفاحةَ والجزرةَ، ووضعَ الخبزَ في الصحنِ.',
        'ثمّ أحضرَ ملعقةً لأختِه الصغيرةِ.',
      ],
      missions: [
        {
          kind: 'pick',
          prompt: 'ماذا غسلَ عمر؟',
          things: [
            t('apple', 'apple', 'تفاحة'),
            t('bread', 'bread', 'خبز'),
            t('carrot', 'carrot', 'جزرة'),
            t('egg', 'egg', 'بيضة'),
            t('banana', 'banana', 'موزة'),
          ],
          answer: ['apple', 'carrot'],
        },
        {
          kind: 'place',
          prompt: 'أين وضع عمر الخبز؟ اسحبه إلى هناك.',
          thing: t('bread', 'bread', 'الخبز'),
          places: [
            t('plate', 'plate', 'الصحن'),
            t('fridge', 'fridge', 'الثلاجة'),
            t('bucket', 'bucket', 'الدلو'),
          ],
          answer: 'plate',
        },
        {
          kind: 'order',
          prompt: 'رتّب ما فعله عمر.',
          events: ['غسل التفاحة والجزرة', 'وضع الخبز في الصحن', 'أحضر ملعقة لأخته'],
        },
      ],
    },
    {
      id: 'sami-garden',
      title: 'سامي في الحديقةِ',
      sentences: [
        'خرجَ سامي إلى الحديقةِ.',
        'سقى الوردةَ بالدلوِ، ثمّ جلسَ تحتَ الشجرةِ يقرأُ كتابًا.',
        'وعندما ظهرَتِ الغيمةُ، فتحَ مظلّتَه.',
      ],
      missions: [
        {
          kind: 'pick',
          prompt: 'ما الأشياء التي استعملها سامي في الحديقة؟',
          things: [
            t('bucket', 'bucket', 'دلو'),
            t('car', 'car', 'سيارة'),
            t('book', 'book', 'كتاب'),
            t('umbrella', 'umbrella', 'مظلة'),
            t('lamp', 'lamp', 'مصباح'),
          ],
          answer: ['bucket', 'book', 'umbrella'],
        },
        {
          kind: 'place',
          prompt: 'أين جلس سامي يقرأ؟ ضع الكتاب هناك.',
          thing: t('book', 'book', 'الكتاب'),
          places: [
            t('tree', 'tree', 'تحت الشجرة'),
            t('house', 'house', 'في البيت'),
            t('car', 'car', 'في السيارة'),
          ],
          answer: 'tree',
        },
        {
          kind: 'order',
          prompt: 'رتّب أحداث القصة.',
          events: ['خرج إلى الحديقة', 'سقى الوردة', 'قرأ تحت الشجرة', 'فتح المظلة'],
        },
      ],
    },
  ],
  hard: [
    {
      id: 'layla-library',
      title: 'رحلة إلى المكتبة',
      sentences: [
        'في صباحِ يومِ الأحدِ، ركبَتْ ليلى الحافلةَ إلى المكتبةِ مع أخيها.',
        'أعادَتْ كتابين، واستعارَتْ كتابًا عن الفضاءِ.',
        'في طريقِ العودةِ بدأَ المطرُ، فأخرجَتْ مظلّتَها ولم يبلّلْها الماءُ.',
      ],
      missions: [
        {
          kind: 'pick',
          prompt: 'بماذا ذهبت ليلى إلى المكتبة؟',
          things: [
            t('car', 'car', 'سيارة'),
            t('bus', 'bus', 'حافلة'),
            t('bicycle', 'bicycle', 'دراجة'),
            t('plane', 'plane', 'طائرة'),
          ],
          answer: ['bus'],
        },
        {
          kind: 'place',
          prompt: 'لماذا لم تتبلّل ليلى؟ ضع الشيء الذي حماها فوق رأسها.',
          thing: t('umbrella', 'umbrella', 'المظلة'),
          places: [
            t('hat', 'hat', 'فوق الرأس'),
            t('shoe', 'shoe', 'عند القدمين'),
            t('bag', 'bag', 'في الحقيبة'),
          ],
          answer: 'hat',
        },
        {
          kind: 'order',
          prompt: 'رتّب الأحداث.',
          events: [
            'ركبت الحافلة',
            'أعادت كتابين',
            'استعارت كتابًا عن الفضاء',
            'بدأ المطر فأخرجت مظلتها',
          ],
        },
      ],
    },
    {
      id: 'khaled-market',
      title: 'خالد في سوق الخضارِ',
      sentences: [
        'اشترى خالدٌ ثلاثَ برتقالاتٍ وجزرتين.',
        'دفعَ للبائعِ وخرجَ من السوقِ.',
        'ثمّ تذكّرَ أنّ أمَّه طلبَتْ حليبًا، فعادَ واشتراه.',
      ],
      missions: [
        {
          kind: 'pick',
          prompt: 'ما كلّ الأشياء التي اشتراها خالد في النهاية؟',
          things: [
            t('orange', 'orange', 'برتقال'),
            t('carrot', 'carrot', 'جزر'),
            t('milk', 'milk', 'حليب'),
            t('bread', 'bread', 'خبز'),
            t('grapes', 'grapes', 'عنب'),
          ],
          answer: ['orange', 'carrot', 'milk'],
        },
        {
          kind: 'place',
          prompt: 'ماذا نسي خالد في المرة الأولى؟ ضعه في الكيس.',
          thing: t('milk', 'milk', 'الحليب'),
          places: [
            t('bag', 'bag', 'الكيس'),
            t('table', 'table', 'الطاولة'),
            t('box', 'box', 'الصندوق'),
          ],
          answer: 'bag',
        },
        {
          kind: 'order',
          prompt: 'رتّب ما فعله خالد.',
          events: ['اشترى البرتقال والجزر', 'دفع للبائع', 'تذكّر الحليب', 'عاد واشترى الحليب'],
        },
      ],
    },
  ],
};

/** Reading comprehension passages: main idea, detail, sequence, simple inference. */
export const PASSAGES: Record<Difficulty, readonly ReadingText[]> = {
  easy: [],
  medium: [
    {
      id: 'bee',
      title: 'النحلةُ النشيطةُ',
      sentences: [
        'تطيرُ النحلةُ من زهرةٍ إلى زهرةٍ.',
        'تجمعُ الرحيقَ وتعودُ إلى الخليّةِ.',
        'في الخليّةِ تصنعُ النحلُ العسلَ.',
        'نحبُّ العسلَ لأنّه حلوٌ ومفيدٌ.',
      ],
      missions: [
        { kind: 'highlight', prompt: 'المس الجملة التي تخبرنا ماذا يصنع النحل.', answer: 2 },
        {
          kind: 'pick',
          prompt: 'من أين تجمع النحلة الرحيق؟',
          things: [
            t('flower', 'flower', 'زهرة'),
            t('tree', 'tree', 'شجرة'),
            t('cup', 'cup', 'كوب'),
          ],
          answer: ['flower'],
        },
        {
          kind: 'order',
          prompt: 'رتّب ما تفعله النحلة.',
          events: ['تطير إلى الزهرة', 'تجمع الرحيق', 'تعود إلى الخلية', 'تصنع العسل'],
        },
      ],
    },
    {
      id: 'rain',
      title: 'يومٌ ممطرٌ',
      sentences: [
        'نظرَ يوسفُ من النافذةِ فرأى الغيومَ.',
        'بعدَ قليلٍ نزلَ المطرُ.',
        'لبسَ يوسفُ حذاءَه وأخذَ مظلّتَه.',
        'مشى إلى المدرسةِ ولم يتبلّلْ.',
      ],
      missions: [
        { kind: 'highlight', prompt: 'المس الجملة التي تقول ماذا أخذ يوسف معه.', answer: 2 },
        {
          kind: 'pick',
          prompt: 'لماذا لم يتبلّل يوسف؟ اختر ما حماه.',
          things: [
            t('umbrella', 'umbrella', 'مظلة'),
            t('ball', 'ball', 'كرة'),
            t('book', 'book', 'كتاب'),
          ],
          answer: ['umbrella'],
        },
        {
          kind: 'order',
          prompt: 'رتّب الأحداث.',
          events: ['رأى الغيوم', 'نزل المطر', 'أخذ مظلته', 'مشى إلى المدرسة'],
        },
      ],
    },
  ],
  hard: [
    {
      id: 'recycling',
      title: 'صندوقُ إعادةِ التدويرِ',
      sentences: [
        'وضعَ معلّمُ الصفِّ صندوقين كبيرين قربَ البابِ.',
        'كتبَ على الأوّلِ «ورق» وعلى الثاني «بلاستيك».',
        'جمعَ التلاميذُ الأوراقَ القديمةَ والقواريرَ الفارغةَ طوالَ الأسبوعِ.',
        'وفي يومِ الخميسِ أرسلوا الصندوقين إلى مصنعٍ يعيدُ صنعَ الأشياءِ من جديدٍ.',
        'قال المعلّمُ: هكذا نحافظُ على نظافةِ مدينتِنا.',
      ],
      missions: [
        {
          kind: 'highlight',
          prompt: 'المس الجملة التي تبيّن لماذا جمع التلاميذ الأشياء (الفكرة الرئيسة).',
          answer: 4,
        },
        { kind: 'highlight', prompt: 'المس الجملة التي تخبرنا متى أُرسل الصندوقان.', answer: 3 },
        {
          kind: 'place',
          prompt: 'في أيّ صندوق توضع الورقة القديمة؟',
          thing: t('paper', 'notebook', 'ورقة قديمة'),
          places: [
            t('paperBox', 'box', 'صندوق الورق'),
            t('plasticBox', 'bucket', 'صندوق البلاستيك'),
          ],
          answer: 'paperBox',
        },
        {
          kind: 'order',
          prompt: 'رتّب الأحداث.',
          events: [
            'وضع المعلم صندوقين',
            'كتب عليهما',
            'جمع التلاميذ الأشياء',
            'أرسلوها إلى المصنع',
          ],
        },
      ],
    },
    {
      id: 'lost-key',
      title: 'المفتاحُ الضائعُ',
      sentences: [
        'عادَتْ مريمُ من المدرسةِ فلم تجدِ المفتاحَ في حقيبتِها.',
        'تذكّرَتْ أنّها أخرجَتْ دفترَها في الحافلةِ.',
        'اتّصلَتْ بأمِّها بالهاتفِ، فطلبَتْ منها أن تنتظرَ عندَ الجيرانِ.',
        'وفي المساءِ أعادَ سائقُ الحافلةِ المفتاحَ.',
      ],
      missions: [
        {
          kind: 'highlight',
          prompt: 'المس الجملة التي تبيّن أين سقط المفتاح على الأرجح.',
          answer: 1,
        },
        {
          kind: 'pick',
          prompt: 'ماذا استعملت مريم لتتصل بأمها؟',
          things: [
            t('phone', 'phone', 'هاتف'),
            t('letter', 'letter', 'رسالة'),
            t('clock', 'clock', 'ساعة'),
          ],
          answer: ['phone'],
        },
        {
          kind: 'order',
          prompt: 'رتّب الأحداث.',
          events: ['لم تجد المفتاح', 'تذكّرت الحافلة', 'اتصلت بأمها', 'أعاد السائق المفتاح'],
        },
      ],
    },
  ],
};
