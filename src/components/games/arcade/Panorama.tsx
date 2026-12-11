import { useEffect, useRef } from 'react';
import { Guide } from '../shared/Adventure';
import { actor, landscape, theme } from './art';
const tales: Record<string, string> = {
  'memory-pairs': 'تفرّقت نجوم المرصد. افتح نجمتين في كل مرة وأعد جمع التوائم.',
  'memory-match': 'أخفت الأصداف أصدقاء البحر. غُص مع الفقمة وتذكّر أين يختبئ كل صديق.',
  'sort-and-match': 'وصلت البضاعة إلى السوق. ساعد الدب في توصيل كل غرض إلى دكّانه.',
  'target-catch': 'حلّق مع العصفور بين المناطيد. اقترب من الهدف أو المسه لتلتقطه.',
  'sequence-train': 'ينتظر الركّاب في المحطّة. اجمع العربات بالترتيب لينطلق القطار.',
  'learning-maze': 'تاهت السلحفاة بين الشعاب. قدها عبر الممرات بالأسهم أو بسحب إصبعك.',
  'word-reading': 'بعثت حيوانات الغابة رسائل. اقفز مع الثعلب واجمع الكلمة المطلوبة.',
  'missing-numbers': 'سقط لوح من الجسر. ابحث عن العدد المفقود واسحبه إلى مكانه.',
  'sentence-builder': 'تناثرت كلمات البريد. التقطها بالترتيب لتصل الرسالة.',
  'pattern-logic': 'فقد القمر الصناعي قطعة من لوحته. ابحث عن الشكل الذي يكمل النمط.',
  'color-memory': 'أرسل المرصد إشارة ضوئية. راقب الألوان ثم كرّرها بالترتيب.',
  'listen-choose': 'يناديك صديق تحت الماء. اضغط على الصوت ثم اسبح نحو صاحب النداء.',
  'balloon-pop': 'طارت الأعداد في السماء. حلّ العملية ثم التقط المنطاد الذي يحمل الناتج.',
  'word-scramble': 'خبّأ الأرنب حروف الكنز. اكتشفها واجمعها لتكوين الكلمة.',
  'spot-it': 'اختبأ أصدقاء الضفدع في الأدغال. استكشف الطريق وابحث عن المطلوب.',
  'story-sequence': 'اختلطت مشاهد المسرحية. اجمع الأحداث من البداية إلى النهاية.',
};
function tale(id: string) {
  return tales[id] ?? 'استكشف الطريق وأكمل المهمة.';
}
export function Panorama({ id }: { id: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (typeof CanvasRenderingContext2D === 'undefined') return;
    const c = ref.current?.getContext('2d');
    if (!c) return;
    const [, kind, , , , color] = theme(id);
    landscape(c, id, 0);
    landscape(c, id, 1);
    c.save();
    c.translate(388, 155);
    c.scale(2.6, 2.6);
    actor(c, kind, color, 1);
    c.restore();
  }, [id]);
  return (
    <div className="arc-opening">
      <canvas ref={ref} width={1024} height={480} className="arc-cover" aria-hidden="true" />
      <p>{tale(id)}</p>
      <Guide instruction={tale(id)} />
    </div>
  );
}
