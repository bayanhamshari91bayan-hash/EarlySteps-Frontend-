import type { ArtId } from '../kit/art';

export type WordTopic = 'school' | 'home' | 'food' | 'vehicles' | 'clothes' | 'nature' | 'kitchen';

/** Familiar Arabic words with their own illustration, first letter and everyday topic. */
export interface PictureWord {
  word: string;
  art: ArtId;
  first: string;
  topic: WordTopic;
  /** The word split into its letters (isolated characters, in reading order). */
  letters: readonly string[];
}

function w(word: string, art: ArtId, topic: WordTopic): PictureWord {
  const letters = Array.from(word);
  const firstChar = letters[0] ?? '';
  // إ / أ are written with alif: the letter the child learns is ا.
  const first = firstChar === 'إ' || firstChar === 'أ' ? 'ا' : firstChar;
  return { word, art, first, topic, letters };
}

export const PICTURE_WORDS: readonly PictureWord[] = [
  w('باب', 'door', 'home'),
  w('بيت', 'house', 'home'),
  w('برتقالة', 'orange', 'food'),
  w('تفاحة', 'apple', 'food'),
  w('تلفاز', 'tv', 'home'),
  w('ثلاجة', 'fridge', 'kitchen'),
  w('جزرة', 'carrot', 'food'),
  w('حقيبة', 'bag', 'school'),
  w('حافلة', 'bus', 'vehicles'),
  w('حليب', 'milk', 'food'),
  w('حذاء', 'shoe', 'clothes'),
  w('خيمة', 'tent', 'nature'),
  w('خبز', 'bread', 'food'),
  w('دفتر', 'notebook', 'school'),
  w('دراجة', 'bicycle', 'vehicles'),
  w('دلو', 'bucket', 'home'),
  w('ذرة', 'corn', 'food'),
  w('رسالة', 'letter', 'school'),
  w('روبوت', 'robot', 'home'),
  w('زهرة', 'flower', 'nature'),
  w('ساعة', 'clock', 'home'),
  w('سيارة', 'car', 'vehicles'),
  w('سرير', 'bed', 'home'),
  w('سمكة', 'fish', 'nature'),
  w('شمس', 'sun', 'nature'),
  w('شجرة', 'tree', 'nature'),
  w('صندوق', 'box', 'home'),
  w('صحن', 'plate', 'kitchen'),
  w('صابون', 'soap', 'home'),
  w('ضفدع', 'frog', 'nature'),
  w('طاولة', 'table', 'home'),
  w('طائرة', 'plane', 'vehicles'),
  w('طماطم', 'tomato', 'food'),
  w('طبل', 'drum', 'home'),
  w('ظرف', 'envelope', 'school'),
  w('عنب', 'grapes', 'food'),
  w('غيمة', 'cloud', 'nature'),
  w('فرشاة', 'brush', 'school'),
  w('قلم', 'pen', 'school'),
  w('قارب', 'boat', 'vehicles'),
  w('قمر', 'moon', 'nature'),
  w('قميص', 'shirt', 'clothes'),
  w('قطار', 'train', 'vehicles'),
  w('قبعة', 'hat', 'clothes'),
  w('كتاب', 'book', 'school'),
  w('كرة', 'ball', 'home'),
  w('كرسي', 'chair', 'home'),
  w('كوب', 'cup', 'kitchen'),
  w('كعكة', 'cake', 'food'),
  w('ليمونة', 'lemon', 'food'),
  w('مفتاح', 'key', 'home'),
  w('موزة', 'banana', 'food'),
  w('مسطرة', 'ruler', 'school'),
  w('مصباح', 'lamp', 'home'),
  w('ملعقة', 'spoon', 'kitchen'),
  w('ممحاة', 'eraser', 'school'),
  w('مقص', 'scissors', 'school'),
  w('مظلة', 'umbrella', 'clothes'),
  w('نافذة', 'window', 'home'),
  w('نجمة', 'star', 'nature'),
  w('هدية', 'gift', 'home'),
  w('هاتف', 'phone', 'home'),
  w('وردة', 'rose', 'nature'),
  w('ورقة', 'leaf', 'nature'),
  w('يد', 'hand', 'home'),
  w('إبريق', 'kettle', 'kitchen'),
];

export const TOPIC_LABELS: Record<WordTopic, string> = {
  school: 'أدوات المدرسة',
  home: 'البيت',
  food: 'الطعام',
  vehicles: 'المواصلات',
  clothes: 'الملابس',
  nature: 'الطبيعة',
  kitchen: 'المطبخ',
};

export function wordsStartingWith(letter: string): PictureWord[] {
  return PICTURE_WORDS.filter((item) => item.first === letter);
}

/** Short words (3–4 letters) are easier to read and to build. */
export function wordsOfLength(min: number, max: number): PictureWord[] {
  return PICTURE_WORDS.filter((item) => item.letters.length >= min && item.letters.length <= max);
}
