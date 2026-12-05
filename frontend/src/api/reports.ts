import { getToken } from './client';

function parseFilename(disposition: string, fallback: string): string {
  if (!disposition) return `${fallback}.pdf`;

  const utf8Match = disposition.match(/filename\*\s*=\s*UTF-8''([^;]+)/i);
  if (utf8Match) {
    try {
      return decodeURIComponent(utf8Match[1].trim());
    } catch {
    }
  }

  const plainMatch = disposition.match(/filename\s*=\s*"?([^";]+)"?/i);
  if (plainMatch) {
    return plainMatch[1].trim();
  }

  return `${fallback}.pdf`;
}

export async function downloadProjectReport(
  projectId: string,
  fallbackName: string = 'report',
): Promise<void> {
  const token = getToken();
  const res = await fetch(`/api/v1/projects/${projectId}/report/pdf`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `HTTP ${res.status}`);
  }

  const disposition = res.headers.get('Content-Disposition') ?? '';
  const filename = parseFilename(disposition, fallbackName);

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}