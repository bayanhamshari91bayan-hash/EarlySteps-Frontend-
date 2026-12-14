import {
  Activity,
  ClipboardList,
  Gamepad2,
  GraduationCap,
  Heart,
  Stethoscope,
  TrendingUp,
  Trophy,
  UserPlus,
  Users,
  type LucideIcon,
} from 'lucide-react';

/**
 * Landing copy from the Replit prototype. Its fabricated or unverifiable claims
 * ("+85% تحسّن", "آمن 100%", "تقارير ذكاء اصطناعي", "تحليل ذكي ودقيق", a fixed age range) are
 * replaced by text that describes what the product actually does.
 */
export const LANDING_COPY = {
  nav: { login: 'تسجيل الدخول', how: 'كيف تعمل', audience: 'لمن المنصة' },
  hero: {
    // Client revision 2026-11: the headline is exactly «اكتشف قدرات طفلك».
    badge: 'منصة للكشف المبكر عن صعوبات التعلم',
    titleStart: 'اكتشف',
    titleHighlight: 'قدرات طفلك',
    description:
      'منصة تفاعلية ممتعة تساعد على اكتشاف صعوبات التعلم مبكراً من خلال ألعاب واختبارات، مع تقارير ومتابعة من الأخصائي للأهالي والمعلمين.',
    features: ['ألعاب واختبارات تفاعلية', 'تقييم مبدئي يراجعه أخصائي', 'توصيات ومتابعة مستمرة'],
    primaryCta: 'سجل مجاناً',
    imageAlt: 'أطفال يتعلّمون باللعب: لعبة حروف على شاشة Early Steps',
    gameTitle: 'لعبة الحروف',
    gameQuestion: 'أين حرف «ب»؟',
    planTitle: 'خطة اليوم',
    planItems: ['لعبة الحروف', 'لعبة الأرقام', 'لعبة الألوان'],
    cheer: 'أحسنت! 🌟',
    scrollHint: 'اكتشف المزيد',
  },
  how: { title: 'كيف تعمل المنصة؟', subtitle: 'أربع خطوات بسيطة من التسجيل إلى المتابعة' },
  audience: { title: 'لمن المنصة؟', subtitle: 'كل شخص حول الطفل له مكانه' },
  footer: {
    description: 'منصة لاكتشاف صعوبات التعلم مبكراً',
    rights: 'جميع الحقوق محفوظة.',
  },
} as const;

export interface HighlightCard {
  id: 'play' | 'follow-up' | 'children';
  title: string;
  subtitle: string;
  icon: LucideIcon;
  tone: 'accent' | 'primary' | 'success';
}

/** Floating cards around the hero illustration (Replit layout, honest content). */
export const HIGHLIGHT_CARDS: readonly HighlightCard[] = [
  {
    id: 'play',
    title: 'ألعاب واختبارات',
    subtitle: 'تجربة ممتعة للطفل',
    icon: Trophy,
    tone: 'accent',
  },
  {
    id: 'follow-up',
    title: 'متابعة مستمرة',
    subtitle: 'تقارير للأهالي والمختصين',
    icon: Activity,
    tone: 'primary',
  },
  {
    id: 'children',
    title: 'مصممة للأطفال',
    subtitle: 'أنشطة ممتعة بلغة بسيطة',
    icon: Heart,
    tone: 'success',
  },
];

export interface LandingStep {
  title: string;
  text: string;
  icon: LucideIcon;
}

/** «كيف تعمل المنصة» — the real product flow (CLAUDE.md §1), no invented claims. */
export const HOW_STEPS: readonly LandingStep[] = [
  {
    title: 'سجّل وأضف طفلك',
    text: 'ينشئ وليّ الأمر حساباً ويضيف بيانات طفله في دقائق.',
    icon: UserPlus,
  },
  {
    title: 'التقييم المبدئي',
    text: 'يلعب الطفل ألعاباً واختبارات قصيرة تناسب عمره.',
    icon: Gamepad2,
  },
  {
    title: 'خطة من الأخصائي',
    text: 'يراجع الأخصائي النتيجة ويبني للطفل خطة تدريبية حسب احتياجه.',
    icon: ClipboardList,
  },
  {
    title: 'متابعة مستمرة',
    text: 'يتابع المعلم والأهل التقدّم، ويكتب الأخصائي التقارير.',
    icon: TrendingUp,
  },
];

export interface LandingAudience {
  title: string;
  points: readonly string[];
  icon: LucideIcon;
  tone: 'violet' | 'teal' | 'sky';
}

/** «لمن المنصة؟» — what each role actually does in the app. */
export const AUDIENCES: readonly LandingAudience[] = [
  {
    title: 'وليّ الأمر',
    points: ['يضيف أطفاله ويتابع ملفاتهم', 'يلعب الطفل أنشطة خطته', 'يقرأ تقرير الأخصائي'],
    icon: Users,
    tone: 'violet',
  },
  {
    title: 'الأخصائي',
    points: ['يراجع نتيجة التقييم المبدئي', 'يبني الخطة التدريبية', 'يكتب التقارير للأهل'],
    icon: Stethoscope,
    tone: 'teal',
  },
  {
    title: 'المعلم',
    points: ['يتابع خطة الطفل ونتائجه', 'يكتب ملاحظاته للأخصائي', 'يتواصل عبر الرسائل'],
    icon: GraduationCap,
    tone: 'sky',
  },
];
