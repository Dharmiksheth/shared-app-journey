export interface ParsedCsvContact {
  first_name: string;
  last_name: string | null;
  email: string | null;
  phone: string | null;
  company: string | null;
  title: string | null;
  segment: string | null;
  tags: string[];
  status: 'active' | 'inactive' | 'do_not_call';
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseContactsCsv(csvText: string): ParsedCsvContact[] {
  const lines = csvText
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  const firstRow = splitCsvLine(lines[0]).map(h => h.toLowerCase().replace(/\s+/g, '_'));
  const hasHeader = firstRow.some(h =>
    ['first_name', 'firstname', 'name', 'email', 'phone'].includes(h)
  );

  const dataLines = hasHeader ? lines.slice(1) : lines;
  const headerIndex = (names: string[], fallback: number) => {
    if (!hasHeader) return fallback;
    const idx = firstRow.findIndex(h => names.includes(h));
    return idx;
  };

  const firstIdx = headerIndex(['first_name', 'firstname', 'name'], 0);
  const lastIdx = headerIndex(['last_name', 'lastname'], 1);
  const emailIdx = headerIndex(['email', 'email_address'], 2);
  const phoneIdx = headerIndex(['phone', 'phone_number', 'mobile'], 3);
  const companyIdx = headerIndex(['company', 'organization'], 4);
  const titleIdx = headerIndex(['title', 'role', 'position'], 5);
  const segmentIdx = headerIndex(['segment'], 6);
  const tagsIdx = headerIndex(['tags'], 7);

  return dataLines
    .map(line => {
      const cols = splitCsvLine(line);
      const rawFirst = (firstIdx >= 0 ? cols[firstIdx] : '') || '';
      const rawLast = (lastIdx >= 0 ? cols[lastIdx] : '') || '';
      const email = (emailIdx >= 0 ? cols[emailIdx] : '') || null;
      const phone = (phoneIdx >= 0 ? cols[phoneIdx] : '') || null;

      let firstName = rawFirst;
      let lastName: string | null = rawLast || null;

      if (!lastName && rawFirst.includes(' ')) {
        const parts = rawFirst.split(/\s+/);
        firstName = parts[0];
        lastName = parts.slice(1).join(' ');
      }

      if (!firstName && !email && !phone) return null;

      const rawTags = tagsIdx >= 0 ? cols[tagsIdx] : '';
      const tags = rawTags
        ? rawTags.split(/[;|]/).map(t => t.trim()).filter(Boolean)
        : [];

      return {
        first_name: firstName || 'Contact',
        last_name: lastName,
        email,
        phone,
        company: (companyIdx >= 0 ? cols[companyIdx] : '') || null,
        title: (titleIdx >= 0 ? cols[titleIdx] : '') || null,
        segment: (segmentIdx >= 0 ? cols[segmentIdx] : '') || null,
        tags,
        status: 'active' as ParsedCsvContact['status'],
      };
    })
    .filter((item): item is ParsedCsvContact => item !== null);
}

export function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function toCsv(headers: string[], rows: Array<Array<unknown>>): string {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map(row => row.map(escapeCsvCell).join(',')),
  ];
  return lines.join('\n');
}

export function downloadTextFile(filename: string, content: string, mimeType = 'text/csv;charset=utf-8;') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
