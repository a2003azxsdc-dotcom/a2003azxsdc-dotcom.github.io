import { addDays, datePart, formatStamp, formatUtcStamp, parseLocalDateTime, uid } from './util.js?v=tfc-test-2026-12-08-4';

function escapeText(value) {
  return String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function fold(line) {
  const bytes = [];
  let current = '';
  for (const ch of line) {
    const size = new TextEncoder().encode(ch).length;
    const used = new TextEncoder().encode(current).length;
    if (used + size > 73) {
      bytes.push(current);
      current = ` ${ch}`;
    } else {
      current += ch;
    }
  }
  bytes.push(current);
  return bytes.join('\r\n');
}

function eventBlock(event) {
  const lines = [
    'BEGIN:VEVENT',
    `UID:${event.uid}`,
    `DTSTAMP:${formatUtcStamp(new Date())}`,
    event.allDay ? `DTSTART;VALUE=DATE:${event.start}` : `DTSTART:${event.start}`,
    event.allDay ? `DTEND;VALUE=DATE:${event.end}` : `DTEND:${event.end}`,
    `SUMMARY:${escapeText(event.summary)}`,
    `DESCRIPTION:${escapeText(event.description)}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'DESCRIPTION:Tax-Free Copilot',
    'TRIGGER:PT0S',
    'END:VALARM',
    'END:VEVENT'
  ];
  return lines.map(fold).join('\r\n');
}

export function buildReminders(vault, text) {
  const trip = vault?.trip || {};
  const events = [];
  const stamp = Date.now().toString(36);

  if (trip.outboundDate) {
    const start = addDays(trip.outboundDate, -3);
    events.push({
      id: 'pretrip-3d',
      allDay: true,
      start: start.replace(/-/g, ''),
      end: addDays(start, 1).replace(/-/g, ''),
      summary: text.pretripSummary,
      description: text.pretripBody
    });
  }
  if (trip.arrivalDate) {
    events.push({
      id: 'arrival-day',
      allDay: true,
      start: trip.arrivalDate.replace(/-/g, ''),
      end: addDays(trip.arrivalDate, 1).replace(/-/g, ''),
      summary: text.arrivalSummary,
      description: text.arrivalBody
    });
  }
  const depart = parseLocalDateTime(trip.departJapanAt);
  if (depart) {
    const remind = new Date(depart.getTime() - 4 * 60 * 60 * 1000);
    const end = new Date(remind.getTime() + 30 * 60 * 1000);
    events.push({
      id: 'depart-4h',
      allDay: false,
      start: formatStamp(remind),
      end: formatStamp(end),
      summary: text.departSummary,
      description: text.departBody
    });
  }
  if (trip.returnHomeDate) {
    const start = addDays(trip.returnHomeDate, 14);
    events.push({
      id: 'post-return-14',
      allDay: true,
      start: start.replace(/-/g, ''),
      end: addDays(start, 1).replace(/-/g, ''),
      summary: text.returnSummary,
      description: text.returnBody
    });
  }
  return events.map((event) => ({ ...event, uid: `tfc-${event.id}-${stamp}-${uid('u')}@tax-refund.local` }));
}

export function buildIcs(events) {
  const body = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Tax-Free Copilot//Reminders//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Tax-Free Copilot',
    ...events.map(eventBlock),
    'END:VCALENDAR',
    ''
  ].join('\r\n');
  return body;
}

export function tripReadyForIcs(trip) {
  return Boolean(trip?.outboundDate || trip?.arrivalDate || trip?.departJapanAt || trip?.returnHomeDate);
}

export function departDate(trip) {
  return datePart(trip?.departJapanAt);
}
