/**
 * Escape a field for RFC 4180 CSV output and neutralize spreadsheet formula triggers (CWE-1236).
 * @param {unknown} value
 * @returns {string}
 */
function escapeCsvField(value) {
  let str = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildAuditCsv({ logs = [], claims = [] }) {
  const rows = [
    ['RecordType', 'Timestamp', 'AgentOrStatus', 'Summary', 'Details'],
    ...logs.map((entry) => [
      'AgentLog',
      entry.displayTime || '',
      entry.agent || '',
      entry.step || '',
      entry.detail || '',
    ]),
    ...claims.map((claim) => [
      'ApprovedClaim',
      claim.approvedAt || '',
      claim.status || 'Approved',
      `${claim.itemTitle || ''} (Code #${claim.pickupCode || ''})`,
      claim.pickupDesk || '',
    ]),
  ];

  return rows.map((row) => row.map(escapeCsvField).join(',')).join('\n');
}

export function buildAuditJson({ logs = [], claims = [], items = [] }) {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      summary: {
        totalItems: items.length,
        approvedClaims: claims.length,
        logEntries: logs.length,
      },
      claims,
      logs,
    },
    null,
    2
  );
}

export function triggerFileDownload(content, filename, mimeType) {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return;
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
