import { useState } from 'react';
import { Link } from 'react-router';
import { OFFERED_REAL_GAME_LIST } from '@/components/games';
import { Buddy } from '@/components/games/shared/World';
import { Gamepad2 } from 'lucide-react';

import { useRoleArea } from '@/hooks/useRoleArea';

import { ActivityCatalog } from '../components/ActivityCatalog';
import type { CatalogItem } from '../components/catalogTypes';
import { GAMES } from '../data/games';

/** Educational games catalogue (Replit `/games`). UI only — local demo content. */
export function GamesCatalogPage() {
  const [level, setLevel] = useState('easy');
  const { paths } = useRoleArea();
  const items: CatalogItem[] = GAMES.map((game) => ({
    id: game.id,
    title: game.title,
    description: game.description,
    category: game.category,
    emoji: game.emoji,
    difficulty: game.difficulty,
    meta: [],
    playTo: paths.gamePlay(game.id) + '?level=' + level,
  }));

  return (
    <>
      <section className="es-library" dir="rtl">
        <header>
          <h2>رحلات اللعب الحرّ</h2>
          <label>
            العمر التقريبي{' '}
            <select
              value={level}
              onChange={(e) => {
                setLevel(e.target.value);
              }}
            >
              <option value="easy">٢–٤ سنوات</option>
              <option value="medium">٥–٧ سنوات</option>
              <option value="hard">٨–١٠ سنوات</option>
            </select>
          </label>
        </header>
        <p>اختر رحلة للتدريب. لا تتغيّر نتائج الخطة.</p>
        <div>
          {OFFERED_REAL_GAME_LIST.map((game, i) => (
            <Link key={game.slug} to={paths.gamePlay(game.slug) + '?level=' + level}>
              <Buddy land={['night', 'orchard', 'sky', 'canyon', 'reef'][i] ?? 'sky'} />
              <strong>
                {game.emoji} {game.name}
              </strong>
              <small>{game.tagline}</small>
            </Link>
          ))}
        </div>
      </section>
      <ActivityCatalog
        kind="game"
        items={items}
        banner={{
          title: 'الألعاب التعليمية',
          subtitle: 'تعلّم والعب في بيئة ممتعة ومفيدة.',
          eyebrow: '🎮 منطقة الألعاب',
          tone: 'sunset',
        }}
        playLabel="العب"
        emptyIcon={<Gamepad2 />}
        emptyTitle="لا توجد ألعاب في هذا التصنيف"
      />
    </>
  );
}
