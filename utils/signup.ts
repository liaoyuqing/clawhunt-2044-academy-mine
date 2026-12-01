/**
 * 报名相关判定与常量。所有金额与权益均由接口下发，前端只做展示，不做任何计算。
 */

/** 报名状态四态，与后端状态字段一一对应。 */
export type SignupStatus = 'signed_up' | 'waitlisted' | 'pending' | 'admitted';

export interface StatusMeta {
  label: string;
  theme: 'success' | 'warning' | 'primary' | 'default';
}

export const STATUS_MAP: Record<SignupStatus, StatusMeta> = {
  signed_up: { label: '已报名', theme: 'success' },
  waitlisted: { label: '待候补', theme: 'warning' },
  pending: { label: '审核中', theme: 'primary' },
  admitted: { label: '已录取', theme: 'default' },
};

/** 已取消是本地展示态，不属于后端四态。 */
export const CANCELLED_STATUS = 'cancelled';
export const CANCELLED_LABEL = '已取消';

/**
 * 是否处于可免费取消的时间窗口。
 * 规则：serverNow 严格小于 free_cancel_deadline 时可免费取消；
 * 恰好等于 deadline 视为已过免费取消时间，不可免费取消。
 */
export function isFreeCancelOpen(freeCancelDeadline: number, serverNow: number): boolean {
  return serverNow < freeCancelDeadline;
}

/** 解析服务端时间，避免本机时钟偏差影响判定。 */
export function resolveServerNow(serverTime: number, fallback?: number): number {
  const usable = Number.isFinite(serverTime) && serverTime > 0 ? serverTime : 0;
  if (usable > 0) return usable;
  if (Number.isFinite(fallback as number) && (fallback as number) > 0) return fallback as number;
  return Date.now();
}

/** 是否展示查看签到码：仅已报名/已录取且接口下发 event_id 时才展示。 */
export function isSignCodeOpen(item: { status: string; event_id?: string | null }): boolean {
  if (!item || !item.event_id) return false;
  if (item.status !== 'signed_up' && item.status !== 'admitted') return false;
  return true;
}

/** 签到码入口提示文案；返回空串表示可以正常打开。 */
export function signCodeHint(item: { status: string; event_id?: string | null }, serverNow: number): string {
  if (!isSignCodeOpen(item)) return '当前场次暂不支持签到码';
  if (item.status === 'admitted') return '请在开课前 15 分钟查看签到码';
  return serverNow > 0 ? '' : '正在同步场次信息';
}

/** 取消确认弹窗文案决策：已过免费取消时间时追加权益不退回警示并把主按钮改为「仍要取消」。 */
export function buildCancelConfirm(freeCancelDeadline: number, serverNow: number) {
  if (isFreeCancelOpen(freeCancelDeadline, serverNow)) {
    return { warn: '', confirmText: '确认取消', freeCancel: true };
  }
  return { warn: '本次权益不退回', confirmText: '仍要取消', freeCancel: false };
}

/** 取消后可撤销窗口（毫秒）。 */
export const UNDO_WINDOW_MS = 3000;
