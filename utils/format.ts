/** 展示层格式化工具，不参与任何业务计算。 */

function pad(value: number): string {
  return value < 10 ? '0' + String(value) : String(value);
}

/** 累计学时格式化：保留 1 位小数。 */
export function formatHours(hours: number): string {
  if (!Number.isFinite(hours)) return '0.0';
  return (Math.round(hours * 10) / 10).toFixed(1);
}

export function formatDateTime(timestamp: number): string {
  const date = new Date(timestamp);
  return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) + ' '
    + pad(date.getHours()) + ':' + pad(date.getMinutes());
}

export function formatRange(startAt: number, endAt: number): string {
  return formatDateTime(startAt) + ' ~ ' + formatDateTime(endAt);
}

/** 距离免费取消截止还剩多少分钟。 */
export function minutesUntil(deadline: number, serverNow: number): number {
  return Math.round((deadline - serverNow) / 60000);
}
