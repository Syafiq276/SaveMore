/**
 * Malaysian National & State Public Holidays (2025–2028)
 * plus optional Google Calendar Public Holidays API sync & .ics calendar export.
 *
 * Dates for Islamic & Lunar holidays follow official Malaysian gazetted / JAKIM calendars
 * (dates marked tentative for 2027–2028 may shift ±1 day upon moon sighting).
 */

export const MALAYSIA_STATES = [
  { id: 'national', label: 'National (All Malaysia)' },
  { id: 'selangor', label: 'Selangor' },
  { id: 'kl', label: 'Kuala Lumpur / Putrajaya' },
  { id: 'penang', label: 'Penang' },
  { id: 'johor', label: 'Johor' },
  { id: 'perak', label: 'Perak' },
  { id: 'negeri_sembilan', label: 'Negeri Sembilan' },
  { id: 'melaka', label: 'Melaka' },
  { id: 'kedah', label: 'Kedah' },
  { id: 'pahang', label: 'Pahang' },
  { id: 'sabah', label: 'Sabah' },
  { id: 'sarawak', label: 'Sarawak' },
];

// Each entry: [YYYY-MM-DD, Name, Scope ('national' or array of state IDs)]
const HOLIDAY_RECORDS = [
  // ======================== 2025 ========================
  ['2025-01-01', "New Year's Day", ['selangor', 'kl', 'penang', 'perak', 'negeri_sembilan', 'melaka', 'pahang', 'sabah', 'sarawak']],
  ['2025-01-29', 'Chinese New Year', 'national'],
  ['2025-01-30', 'Chinese New Year (Day 2)', 'national'],
  ['2025-02-01', 'Federal Territory Day', ['kl']],
  ['2025-02-11', 'Thaipusam', ['selangor', 'kl', 'penang', 'johor', 'perak', 'negeri_sembilan', 'kedah']],
  ['2025-03-18', 'Nuzul Al-Quran', ['selangor', 'kl', 'penang', 'perak', 'pahang']],
  ['2025-03-23', "Sultan of Johor's Birthday", ['johor']],
  ['2025-03-31', 'Hari Raya Aidilfitri', 'national'],
  ['2025-04-01', 'Hari Raya Aidilfitri (Day 2)', 'national'],
  ['2025-05-01', 'Labour Day', 'national'],
  ['2025-05-12', 'Wesak Day', 'national'],
  ['2025-06-02', "Agong's Birthday", 'national'],
  ['2025-06-07', 'Hari Raya Haji', 'national'],
  ['2025-06-27', 'Awal Muharram', 'national'],
  ['2025-07-07', 'George Town Heritage Day', ['penang']],
  ['2025-07-12', "Penang Governor's Birthday", ['penang']],
  ['2025-08-31', 'National Day (Merdeka)', 'national'],
  ['2025-09-05', 'Maulidur Rasul', 'national'],
  ['2025-09-16', 'Malaysia Day', 'national'],
  ['2025-10-20', 'Deepavali', ['selangor', 'kl', 'penang', 'johor', 'perak', 'negeri_sembilan', 'melaka', 'kedah', 'pahang', 'sabah']],
  ['2025-11-07', "Sultan of Perak's Birthday", ['perak']],
  ['2025-12-11', "Sultan of Selangor's Birthday", ['selangor']],
  ['2025-12-25', 'Christmas Day', 'national'],

  // ======================== 2026 ========================
  ['2026-01-01', "New Year's Day", ['selangor', 'kl', 'penang', 'perak', 'negeri_sembilan', 'melaka', 'pahang', 'sabah', 'sarawak']],
  ['2026-01-14', "YDPB Negeri Sembilan's Birthday", ['negeri_sembilan']],
  ['2026-02-01', 'Federal Territory Day', ['kl']],
  ['2026-02-01', 'Thaipusam', ['selangor', 'kl', 'penang', 'johor', 'perak', 'negeri_sembilan', 'kedah']],
  ['2026-02-17', 'Chinese New Year', 'national'],
  ['2026-02-18', 'Chinese New Year (Day 2)', 'national'],
  ['2026-03-07', 'Nuzul Al-Quran', ['selangor', 'kl', 'penang', 'perak', 'pahang']],
  ['2026-03-20', 'Hari Raya Aidilfitri', 'national'],
  ['2026-03-21', 'Hari Raya Aidilfitri (Day 2)', 'national'],
  ['2026-03-23', "Sultan of Johor's Birthday", ['johor']],
  ['2026-05-01', 'Labour Day', 'national'],
  ['2026-05-27', 'Hari Raya Haji', 'national'],
  ['2026-05-31', 'Wesak Day', 'national'],
  ['2026-06-01', "Agong's Birthday", 'national'],
  ['2026-06-17', 'Awal Muharram', 'national'],
  ['2026-07-07', 'George Town Heritage Day', ['penang']],
  ['2026-07-11', "Penang Governor's Birthday", ['penang']],
  ['2026-08-25', 'Maulidur Rasul', 'national'],
  ['2026-08-31', 'National Day (Merdeka)', 'national'],
  ['2026-09-16', 'Malaysia Day', 'national'],
  ['2026-11-06', "Sultan of Perak's Birthday", ['perak']],
  ['2026-11-08', 'Deepavali', ['selangor', 'kl', 'penang', 'johor', 'perak', 'negeri_sembilan', 'melaka', 'kedah', 'pahang', 'sabah']],
  ['2026-12-11', "Sultan of Selangor's Birthday", ['selangor']],
  ['2026-12-25', 'Christmas Day', 'national'],

  // ======================== 2027 ========================
  ['2027-01-01', "New Year's Day", ['selangor', 'kl', 'penang', 'perak', 'negeri_sembilan', 'melaka', 'pahang', 'sabah', 'sarawak']],
  ['2027-01-14', "YDPB Negeri Sembilan's Birthday", ['negeri_sembilan']],
  ['2027-01-22', 'Thaipusam', ['selangor', 'kl', 'penang', 'johor', 'perak', 'negeri_sembilan', 'kedah']],
  ['2027-02-01', 'Federal Territory Day', ['kl']],
  ['2027-02-06', 'Chinese New Year', 'national'],
  ['2027-02-07', 'Chinese New Year (Day 2)', 'national'],
  ['2027-02-24', 'Nuzul Al-Quran', ['selangor', 'kl', 'penang', 'perak', 'pahang']],
  ['2027-03-10', 'Hari Raya Aidilfitri', 'national'],
  ['2027-03-11', 'Hari Raya Aidilfitri (Day 2)', 'national'],
  ['2027-03-23', "Sultan of Johor's Birthday", ['johor']],
  ['2027-05-01', 'Labour Day', 'national'],
  ['2027-05-17', 'Hari Raya Haji', 'national'],
  ['2027-05-20', 'Wesak Day', 'national'],
  ['2027-06-06', 'Awal Muharram', 'national'],
  ['2027-06-07', "Agong's Birthday", 'national'],
  ['2027-07-07', 'George Town Heritage Day', ['penang']],
  ['2027-07-10', "Penang Governor's Birthday", ['penang']],
  ['2027-08-15', 'Maulidur Rasul', 'national'],
  ['2027-08-31', 'National Day (Merdeka)', 'national'],
  ['2027-09-16', 'Malaysia Day', 'national'],
  ['2027-10-29', 'Deepavali', ['selangor', 'kl', 'penang', 'johor', 'perak', 'negeri_sembilan', 'melaka', 'kedah', 'pahang', 'sabah']],
  ['2027-11-05', "Sultan of Perak's Birthday", ['perak']],
  ['2027-12-11', "Sultan of Selangor's Birthday", ['selangor']],
  ['2027-12-25', 'Christmas Day', 'national'],

  // ======================== 2028 ========================
  ['2028-01-01', "New Year's Day", ['selangor', 'kl', 'penang', 'perak', 'negeri_sembilan', 'melaka', 'pahang', 'sabah', 'sarawak']],
  ['2028-01-14', "YDPB Negeri Sembilan's Birthday", ['negeri_sembilan']],
  ['2028-01-26', 'Chinese New Year', 'national'],
  ['2028-01-27', 'Chinese New Year (Day 2)', 'national'],
  ['2028-02-01', 'Federal Territory Day', ['kl']],
  ['2028-02-10', 'Thaipusam', ['selangor', 'kl', 'penang', 'johor', 'perak', 'negeri_sembilan', 'kedah']],
  ['2028-02-13', 'Nuzul Al-Quran', ['selangor', 'kl', 'penang', 'perak', 'pahang']],
  ['2028-02-27', 'Hari Raya Aidilfitri', 'national'],
  ['2028-02-28', 'Hari Raya Aidilfitri (Day 2)', 'national'],
  ['2028-03-23', "Sultan of Johor's Birthday", ['johor']],
  ['2028-05-01', 'Labour Day', 'national'],
  ['2028-05-05', 'Hari Raya Haji', 'national'],
  ['2028-05-09', 'Wesak Day', 'national'],
  ['2028-05-25', 'Awal Muharram', 'national'],
  ['2028-06-05', "Agong's Birthday", 'national'],
  ['2028-07-07', 'George Town Heritage Day', ['penang']],
  ['2028-07-08', "Penang Governor's Birthday", ['penang']],
  ['2028-08-03', 'Maulidur Rasul', 'national'],
  ['2028-08-31', 'National Day (Merdeka)', 'national'],
  ['2028-09-16', 'Malaysia Day', 'national'],
  ['2028-10-17', 'Deepavali', ['selangor', 'kl', 'penang', 'johor', 'perak', 'negeri_sembilan', 'melaka', 'kedah', 'pahang', 'sabah']],
  ['2028-11-03', "Sultan of Perak's Birthday", ['perak']],
  ['2028-12-11', "Sultan of Selangor's Birthday", ['selangor']],
  ['2028-12-25', 'Christmas Day', 'national'],
];

/**
 * Returns a map of `YYYY-MM-DD` -> { name, scope, isNational, source }
 * filtered for the chosen Malaysian state, merged with any custom/Google-synced holidays.
 */
export function getHolidaysForState(stateId = 'selangor', customHolidays = {}) {
  const map = {};

  for (const [iso, name, scope] of HOLIDAY_RECORDS) {
    const applies =
      scope === 'national' ||
      stateId === 'all' ||
      (Array.isArray(scope) && scope.includes(stateId));

    if (!applies) continue;

    if (map[iso]) {
      // Combine overlapping holidays on the same date (e.g., FT Day & Thaipusam)
      if (!map[iso].name.includes(name)) {
        map[iso] = {
          ...map[iso],
          name: `${map[iso].name} / ${name}`,
        };
      }
    } else {
      map[iso] = {
        date: iso,
        name,
        isNational: scope === 'national',
        source: 'builtin',
      };
    }
  }

  // Merge Google Calendar synced or custom holidays
  if (customHolidays && typeof customHolidays === 'object') {
    for (const [iso, item] of Object.entries(customHolidays)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || !item?.name) continue;
      map[iso] = {
        date: iso,
        name: String(item.name),
        isNational: true,
        source: item.source || 'google',
      };
    }
  }

  return map;
}

/**
 * Fetches Malaysian Public Holidays directly from Google Calendar Public Holidays API
 * using the user's optional Google Calendar API Key (client-side, no backend needed).
 */
export async function fetchGoogleMalaysiaHolidays({
  apiKey,
  calendarId = 'en.malaysia#holiday@group.v.calendar.google.com',
  yearStart = 2025,
  yearEnd = 2028,
}) {
  const trimmedKey = String(apiKey || '').trim();
  if (!trimmedKey) {
    throw new Error('Please enter your Google Calendar API key first.');
  }

  const encodedId = encodeURIComponent(calendarId);
  const timeMin = encodeURIComponent(`${yearStart}-01-01T00:00:00Z`);
  const timeMax = encodeURIComponent(`${yearEnd}-12-31T23:59:59Z`);
  const url = `https://www.googleapis.com/calendar/v3/calendars/${encodedId}/events?key=${encodeURIComponent(
    trimmedKey
  )}&timeMin=${timeMin}&timeMax=${timeMax}&singleEvents=true&orderBy=startTime&maxResults=500`;

  const response = await fetch(url);
  if (!response.ok) {
    let detail = `HTTP ${response.status}`;
    try {
      const errJson = await response.json();
      detail = errJson?.error?.message || detail;
    } catch {
      // ignore json parse failure
    }
    throw new Error(`Google Calendar API error: ${detail}`);
  }

  const data = await response.json();
  const synced = {};
  for (const ev of data.items || []) {
    const startDate = ev?.start?.date || ev?.start?.dateTime?.slice(0, 10);
    if (!startDate || !/^\d{4}-\d{2}-\d{2}$/.test(startDate)) continue;
    synced[startDate] = {
      name: String(ev.summary || 'Public Holiday').slice(0, 80),
      source: 'google',
    };
  }
  return synced;
}

/**
 * Generates an RFC-5545 `.ics` file for a month's shifts so the user can import
 * their SaveMore roster directly into Google Calendar / Apple Calendar in 1 click!
 */
export function exportMonthRosterToICS(monthKey, monthEntries = {}, shiftMap = {}) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SaveMore MY//QC Technician Roster//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];

  const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';

  for (const [iso, entry] of Object.entries(monthEntries || {}).sort()) {
    if (!entry || !entry.type || entry.type === 'off') continue;
    const meta = shiftMap[entry.type];
    const ot = Number(entry.otHours) || 0;
    const summary = `${meta?.label || entry.type}${ot > 0 ? ` (+${ot}h OT)` : ''}`;
    const ymd = iso.replace(/-/g, '');

    let dtStart = `DTSTART;VALUE=DATE:${ymd}`;
    let dtEnd = '';

    // Set exact local Asia/Kuala_Lumpur shift times
    const [y, m, d] = iso.split('-').map(Number);
    const nextDay = new Date(y, m - 1, d + 1);
    const nextYmd = `${nextDay.getFullYear()}${String(
      nextDay.getMonth() + 1
    ).padStart(2, '0')}${String(nextDay.getDate()).padStart(2, '0')}`;

    if (entry.type === 'day12' || entry.type === 'rest' || entry.type === 'ph') {
      dtStart = `DTSTART;TZID=Asia/Kuala_Lumpur:${ymd}T080000`;
      dtEnd = `DTEND;TZID=Asia/Kuala_Lumpur:${ymd}T200000`;
    } else if (entry.type === 'night12') {
      dtStart = `DTSTART;TZID=Asia/Kuala_Lumpur:${ymd}T200000`;
      dtEnd = `DTEND;TZID=Asia/Kuala_Lumpur:${nextYmd}T080000`;
    } else if (entry.type === 'normal85') {
      const endHour = Math.min(23, 17 + Math.round(ot));
      dtStart = `DTSTART;TZID=Asia/Kuala_Lumpur:${ymd}T080000`;
      dtEnd = `DTEND;TZID=Asia/Kuala_Lumpur:${ymd}T${String(endHour).padStart(
        2,
        '0'
      )}0000`;
    } else {
      dtEnd = `DTEND;VALUE=DATE:${nextYmd}`;
    }

    lines.push(
      'BEGIN:VEVENT',
      `UID:savemore-${iso}-${entry.type}@savemore.my`,
      `DTSTAMP:${stamp}`,
      dtStart,
      dtEnd,
      `SUMMARY:${summary}`,
      `DESCRIPTION:SaveMore MY QC Shift (${meta?.summary || ''})`,
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');

  const blob = new Blob([lines.join('\r\n')], {
    type: 'text/calendar;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `savemore-roster-${monthKey}.ics`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
