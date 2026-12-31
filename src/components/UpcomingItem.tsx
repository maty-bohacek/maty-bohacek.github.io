import Link from 'next/link';

export interface UpcomingEvent {
  id: string;
  date: string;
  endDate?: string; // Last day, for multi-day events
  title: string;
  type: 'talk' | 'keynote' | 'conference' | 'workshop' | 'event' | 'panel' | 'poster';
  location?: string;
  link?: string;
}

interface UpcomingItemProps {
  event: UpcomingEvent;
}

const typeStyles = {
  talk: { bg: 'bg-primary-100', text: 'text-primary-700', label: 'Talk' },
  keynote: { bg: 'bg-primary-100', text: 'text-primary-700', label: 'Keynote' },
  conference: { bg: 'bg-swiss-blue/10', text: 'text-swiss-blue', label: 'Conference' },
  workshop: { bg: 'bg-swiss-orange/10', text: 'text-swiss-orange', label: 'Workshop' },
  event: { bg: 'bg-swiss-pink/10', text: 'text-swiss-pink', label: 'Event' },
  panel: { bg: 'bg-swiss-pink/10', text: 'text-swiss-pink', label: 'Panel' },
  poster: { bg: 'bg-swiss-teal/10', text: 'text-swiss-teal', label: 'Poster' },
};

export default function UpcomingItem({ event }: UpcomingItemProps) {
  const { date, endDate, title, type, location, link } = event;
  const style = typeStyles[type];

  // Dates are plain days, parsed as UTC midnight, so format them in UTC too.
  // A range collapses what the two days share, e.g. "Apr 3 – 4, 2027".
  const formattedDate = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).formatRange(new Date(date), new Date(endDate || date));

  const content = (
    <div className="group">
      {/* Date & Location */}
      <div className="text-sm text-neutral-500">
        <time dateTime={date}>{formattedDate}</time>
        {location && <span>; {location}</span>}
      </div>

      {/* Title & Label */}
      <h4 className={`mt-1 font-medium text-neutral-900 ${link ? 'group-hover:text-primary-600 transition-colors' : ''}`}>
        {title}{' '}
        <span className={`ml-1 whitespace-nowrap text-xs font-semibold font-ui px-1.5 py-0.5 ${style.bg} ${style.text}`}>
          {style.label}
        </span>
      </h4>
    </div>
  );

  if (link) {
    return (
      <Link
        href={link}
        target={link.startsWith('http') ? '_blank' : undefined}
        rel={link.startsWith('http') ? 'noopener noreferrer' : undefined}
        className="block py-3 first:pt-0 border-b border-neutral-200 last:border-0"
      >
        {content}
      </Link>
    );
  }

  return <div className="py-3 first:pt-0 border-b border-neutral-200 last:border-0">{content}</div>;
}
