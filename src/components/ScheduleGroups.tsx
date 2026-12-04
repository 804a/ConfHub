import type { Talk } from '../types';
import { formatDate } from '../utils/format';
import { groupTalksByDate } from '../utils/schedule';
import TalkCard from './TalkCard';

interface Props {
  talks: Talk[];
  groupTimeSlots?: boolean;
  canRemove?: boolean;
}

export default function ScheduleGroups({ talks, groupTimeSlots = false, canRemove = false }: Props) {
  return Object.entries(groupTalksByDate(talks)).map(([date, dayTalks]) => {
    const slots = new Map<string, Talk[]>();
    if (groupTimeSlots) {
      for (const talk of dayTalks) {
        const slot = slots.get(talk.startTime);
        if (slot) slot.push(talk);
        else slots.set(talk.startTime, [talk]);
      }
    }
    return (
      <section key={date} className="schedule-day">
        <h2>{formatDate(date)}</h2>
        {groupTimeSlots ? [...slots].map(([time, slot]) => (
          <section key={time} className="schedule-slot">
            <h3>{time}</h3>
            <div className="talk-list">
              {slot.map(talk => <TalkCard key={talk.id} talk={talk} canRemove={canRemove} />)}
            </div>
          </section>
        )) : (
          <div className="talk-list">
            {dayTalks.map(talk => <TalkCard key={talk.id} talk={talk} canRemove={canRemove} />)}
          </div>
        )}
      </section>
    );
  });
}
