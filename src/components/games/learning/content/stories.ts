import type { ArtId } from '../kit/art';

/** One step of a daily routine or short story, drawn with the illustration set. */
export interface Scene {
  art: readonly ArtId[];
  caption: string;
}

export interface Routine {
  id: string;
  title: string;
  scenes: readonly Scene[];
}

/** Everyday sequences (the order is the order of the array). */
export const ROUTINES: readonly Routine[] = [
  {
    id: 'school-morning',
    title: 'الاستعداد للمدرسة',
    scenes: [
      { art: ['bed_alarm'], caption: 'يرنّ المنبّه فيستيقظ' },
      { art: ['toothbrush'], caption: 'ينظّف أسنانه' },
      { art: ['shirt'], caption: 'يلبس ملابسه' },
      { art: ['backpack'], caption: 'يحمل حقيبته' },
      { art: ['school'], caption: 'يدخل المدرسة' },
    ],
  },
  {
    id: 'wash-hands',
    title: 'غسل اليدين',
    scenes: [
      { art: ['water'], caption: 'يفتح الماء ويبلّل يديه' },
      { art: ['soap'], caption: 'يفرك يديه بالصابون' },
      { art: ['hand'], caption: 'يشطف يديه بالماء' },
      { art: ['towel'], caption: 'ينشّف يديه بالمنشفة' },
    ],
  },
  {
    id: 'plant-flower',
    title: 'زراعة زهرة',
    scenes: [
      { art: ['seed'], caption: 'يضع البذرة في التراب' },
      { art: ['bucket'], caption: 'يسقيها بالماء' },
      { art: ['sprout'], caption: 'تنبت ورقتان صغيرتان' },
      { art: ['flower'], caption: 'تتفتّح الزهرة' },
    ],
  },
  {
    id: 'salad',
    title: 'تحضير السلطة',
    scenes: [
      { art: ['tomato', 'carrot'], caption: 'يغسل الخضار' },
      { art: ['salad'], caption: 'يقطّعها ويضعها في الوعاء' },
      { art: ['spoon'], caption: 'يخلط السلطة' },
      { art: ['plate'], caption: 'يقدّمها على المائدة' },
    ],
  },
  {
    id: 'school-supplies',
    title: 'ترتيب الأدوات المدرسية',
    scenes: [
      { art: ['pencil'], caption: 'يبري قلم الرصاص' },
      { art: ['notebook', 'book'], caption: 'يرتّب الكتب والدفاتر' },
      { art: ['ruler', 'eraser'], caption: 'يضع المسطرة والممحاة' },
      { art: ['backpack'], caption: 'يغلق حقيبته' },
    ],
  },
  {
    id: 'make-tea',
    title: 'تحضير الشاي مع الجدّة',
    scenes: [
      { art: ['water'], caption: 'تملأ الإبريق بالماء' },
      { art: ['kettle'], caption: 'يغلي الماء في الإبريق' },
      { art: ['cup'], caption: 'تسكب الشاي في الكوب' },
      { art: ['cake'], caption: 'يجلسان ويأكلان الكعك' },
    ],
  },
];
