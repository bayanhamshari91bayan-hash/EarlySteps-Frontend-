import { ClipboardList, Gamepad2, ListChecks } from 'lucide-react';
import { Link } from 'react-router';

import { ServerImage } from '@/components/shared/ServerImage';
import { ADMIN_PATHS } from '@/constants/routes';
import type { ActivityType } from '@/services/api/activityType';
import { mediaKeys } from '@/services/media/localMedia';

import type { ActivitySummary } from '../types';

import cards from './GameTemplatesSection.module.css';

/**
 * The category's saved tests or games as cards like the ready ones (client revision 2026-12-09:
 * one design for everything in the category). Each card opens the activity's questions page.
 * Rendered as `<li>` items inside a ready section's grid, or in their own grid.
 */
export function SavedActivityCards({
  type,
  activities,
}: {
  type: ActivityType;
  activities: readonly ActivitySummary[];
}) {
  const Fallback = type === 'game' ? Gamepad2 : ClipboardList;
  return (
    <>
      {activities.map((activity) => {
        const title = activity.title || 'نشاط بلا عنوان';
        return (
          <li key={activity.id} className={cards.card} data-clickable="true">
            <div className={cards.head}>
              <span className={cards.icon} aria-hidden="true">
                <ServerImage
                  path={activity.iconUrl}
                  mediaKey={mediaKeys.activity(type, activity.id)}
                  alt=""
                  fallback={<Fallback />}
                />
              </span>
              <h2 className={cards.name}>
                <Link to={ADMIN_PATHS.activityDetail(type, activity.id)} className={cards.open}>
                  {title}
                </Link>
              </h2>
            </div>
            {activity.description ? <p className={cards.tagline}>{activity.description}</p> : null}
            <p className={cards.skill}>
              <ListChecks aria-hidden="true" />
              {activity.questionCount === null
                ? 'أسئلة محفوظة على الخادم'
                : `${activity.questionCount.toString()} أسئلة`}
            </p>
          </li>
        );
      })}
    </>
  );
}
