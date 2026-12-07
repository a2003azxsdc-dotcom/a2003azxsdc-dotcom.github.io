/**
 * RFC 5545 .ics Calendar Generator for Trip Tax-Refund Milestones
 * (Spec §五 Track 1: 3 days before departure, arrival day, 4 hours before return)
 */

function pad2(n) {
  return String(n).padStart(2, '0');
}

function formatUtcTimestamp(date) {
  return (
    date.getUTCFullYear() +
    pad2(date.getUTCMonth() + 1) +
    pad2(date.getUTCDate()) +
    'T' +
    pad2(date.getUTCHours()) +
    pad2(date.getUTCMinutes()) +
    pad2(date.getUTCSeconds()) +
    'Z'
  );
}

function formatLocalDateTime(dateStr, hh = 9, mm = 0) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return `${y}${pad2(m)}${pad2(d)}T${pad2(hh)}${pad2(mm)}00`;
}

function shiftDate(dateStr, deltaDays) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d + deltaDays);
  return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
}

function escapeIcs(text) {
  return String(text || '')
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

export function buildTripIcs({ departDate, returnDate, returnTime = '14:00', labels }) {
  const nowStamp = formatUtcTimestamp(new Date());
  const events = [];

  if (departDate) {
    const pre3 = shiftDate(departDate, -3);
    events.push({
      uid: `tfc-agy-pre3-${pre3}@antigravity`,
      dtStart: formatLocalDateTime(pre3, 20, 0),
      dtEnd: formatLocalDateTime(pre3, 20, 30),
      summary: labels.pre3Summary,
      description: labels.pre3Desc
    });

    events.push({
      uid: `tfc-agy-arrive-${departDate}@antigravity`,
      dtStart: formatLocalDateTime(departDate, 14, 0),
      dtEnd: formatLocalDateTime(departDate, 14, 30),
      summary: labels.arriveSummary,
      description: labels.arriveDesc
    });
  }

  if (returnDate) {
    const [rh, rm] = (returnTime || '14:00').split(':').map(Number);
    const alertHour = Math.max(0, (Number.isNaN(rh) ? 14 : rh) - 4);
    const alertMin = Number.isNaN(rm) ? 0 : rm;
    events.push({
      uid: `tfc-agy-return-${returnDate}@antigravity`,
      dtStart: formatLocalDateTime(returnDate, alertHour, alertMin),
      dtEnd: formatLocalDateTime(returnDate, Math.min(23, alertHour + 1), alertMin),
      summary: labels.returnSummary,
      description: labels.returnDesc
    });
  }

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Antigravity//Japan Tax-Refund Manager//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH'
  ];

  for (const ev of events) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${ev.uid}`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART:${ev.dtStart}`,
      `DTEND:${ev.dtEnd}`,
      `SUMMARY:${escapeIcs(ev.summary)}`,
      `DESCRIPTION:${escapeIcs(ev.description)}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'TRIGGER:-PT15M',
      `DESCRIPTION:${escapeIcs(ev.summary)}`,
      'END:VALARM',
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}

export function downloadIcsFile(icsContent, filename = 'japan-tax-refund-reminders.ics') {
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    a.remove();
    URL.revokeObjectURL(url);
  }, 1500);
}
