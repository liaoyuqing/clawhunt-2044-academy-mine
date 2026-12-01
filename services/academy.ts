/**
 * 会员空间平台「我的学习」页接口层。当前为演示实现，返回与提案契约一致的 mock 数据。
 * 字段全部 snake_case；权益剩余、金额等只透出接口数值，前端不做任何计算。
 */

import { buildMockDataset, MockDataset, MockScenario } from '../mocks/academy';

export interface AcademySummary {
  completed_count: number;
  hours: number;
  is_entitlement_member: boolean;
  entitlement_left: number;
  entitlement_total: number;
  server_time: number;
}

export interface AcademyUpcoming {
  signup_id: string;
  course_name: string;
  session_label: string;
  start_at: number;
  end_at: number;
  venue_name: string;
  status: string;
  event_id: string | null;
  free_cancel_deadline: number;
  can_cancel: boolean;
  instructor_name: string;
  is_instructor: boolean;
}

export interface AcademyRecord {
  record_id: string;
  course_name: string;
  session_label: string;
  finished_at: number;
  duration_minutes: number;
  status: string;
  can_rate: boolean;
  rated: boolean;
}

export interface AcademyApplication {
  application_id: string;
  camp_name: string;
  submitted_at: number;
  stage: string;
  stage_index: number;
  stage_total: number;
  can_reapply: boolean;
}

export interface PageResult<T> {
  list: T[];
  has_more: boolean;
  next_cursor: string | null;
}

let dataset: MockDataset = buildMockDataset('member');
let activeScenario: MockScenario = 'member';

/** 页面入口预填场景，走同一套渲染与校验路径。 */
export function setScenario(scenario: MockScenario): void {
  activeScenario = scenario;
  dataset = buildMockDataset(scenario);
}

export function getScenario(): MockScenario {
  return activeScenario;
}

function delay<T>(value: T): Promise<T> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(value), 0);
  });
}

export function fetchSummary(): Promise<AcademySummary> {
  return delay({ ...dataset.summary });
}

function paginate<T>(all: T[], cursor: string | null, limit: number): PageResult<T> {
  const start = cursor ? Number.parseInt(cursor, 10) : 0;
  const safeStart = Number.isFinite(start) && start > 0 ? start : 0;
  const slice = all.slice(safeStart, safeStart + limit);
  const next = safeStart + slice.length;
  return {
    list: slice,
    has_more: next < all.length,
    next_cursor: next < all.length ? String(next) : null,
  };
}

export function fetchUpcoming(cursor: string | null, limit = 5): Promise<PageResult<AcademyUpcoming>> {
  return delay(paginate(dataset.upcoming as AcademyUpcoming[], cursor, limit));
}

export function fetchRecords(cursor: string | null, limit = 5): Promise<PageResult<AcademyRecord>> {
  return delay(paginate(dataset.records as AcademyRecord[], cursor, limit));
}

export function fetchApplications(cursor: string | null, limit = 5): Promise<PageResult<AcademyApplication>> {
  return delay(paginate(dataset.applications as AcademyApplication[], cursor, limit));
}

export interface CancelResult {
  success: boolean;
  signup_id: string;
  undoable: boolean;
  message: string;
}

export function cancelSignup(signupId: string): Promise<CancelResult> {
  const item = dataset.upcoming.find((entry) => entry.signup_id === signupId);
  if (!item) {
    return delay({ success: false, signup_id: signupId, undoable: false, message: '报名记录不存在' });
  }
  if (!item.can_cancel) {
    return delay({ success: false, signup_id: signupId, undoable: false, message: '当前状态不可取消' });
  }
  const previous = item.status;
  item.status = 'cancelled';
  item.can_cancel = false;
  item.event_id = null;
  return delay({
    success: true,
    signup_id: signupId,
    undoable: true,
    message: previous === 'signed_up' ? '已取消报名，可在 3 秒内撤销' : '已取消报名',
  });
}

export function undoCancel(signupId: string): Promise<CancelResult> {
  const item = dataset.upcoming.find((entry) => entry.signup_id === signupId);
  if (!item) {
    return delay({ success: false, signup_id: signupId, undoable: false, message: '报名记录不存在' });
  }
  item.status = 'signed_up';
  item.can_cancel = true;
  return delay({ success: true, signup_id: signupId, undoable: false, message: '已撤销取消，报名恢复' });
}

export function fetchRatingTarget(signupId: string): Promise<AcademyRecord | null> {
  const record = dataset.records.find((entry) => entry.record_id === signupId);
  return delay(record ? { ...record } : null);
}
