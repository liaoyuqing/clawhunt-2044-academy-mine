import { beforeEach, describe, expect, it } from 'vitest';
import {
  CANCELLED_LABEL,
  CANCELLED_STATUS,
  UNDO_WINDOW_MS,
  buildCancelConfirm,
  isFreeCancelOpen,
  isSignCodeOpen,
  resolveServerNow,
  signCodeHint,
  STATUS_MAP,
} from '../utils/signup';
import { formatDateTime, formatHours, formatRange, minutesUntil } from '../utils/format';
import { createTabState, createTabsController } from '../hooks/useTabs';
import * as academy from '../services/academy';

describe('isFreeCancelOpen 边界', () => {
  const deadline = 1000;
  it('早于截止时间可以免费取消', () => {
    expect(isFreeCancelOpen(deadline, deadline - 1)).toBe(true);
  });
  it('恰好等于截止时间视为不可免费取消', () => {
    expect(isFreeCancelOpen(deadline, deadline)).toBe(false);
  });
  it('晚于截止时间不可免费取消', () => {
    expect(isFreeCancelOpen(deadline, deadline + 1)).toBe(false);
  });
});

describe('STATUS_MAP 四态完备', () => {
  it('覆盖四个报名状态且文案主题齐全', () => {
    expect(Object.keys(STATUS_MAP).sort()).toEqual(['admitted', 'pending', 'signed_up', 'waitlisted']);
    (Object.keys(STATUS_MAP) as Array<keyof typeof STATUS_MAP>).forEach((key) => {
      expect(STATUS_MAP[key].label.length).toBeGreaterThan(0);
      expect(['success', 'warning', 'primary', 'default']).toContain(STATUS_MAP[key].theme);
    });
  });
  it('取消态是独立展示态，不属于四态', () => {
    expect(CANCELLED_STATUS).toBe('cancelled');
    expect(CANCELLED_LABEL).toBe('已取消');
    expect(STATUS_MAP).not.toHaveProperty('cancelled');
    expect(UNDO_WINDOW_MS).toBe(3000);
  });
});

describe('buildCancelConfirm', () => {
  const deadline = 5000;
  it('免费取消窗口内无警示且按钮为确认取消', () => {
    expect(buildCancelConfirm(deadline, deadline - 1)).toEqual({ warn: '', confirmText: '确认取消', freeCancel: true });
  });
  it('恰好等于截止时间追加权益不退回且按钮为仍要取消', () => {
    expect(buildCancelConfirm(deadline, deadline)).toEqual({ warn: '本次权益不退回', confirmText: '仍要取消', freeCancel: false });
  });
  it('已过截止时间追加权益不退回且按钮为仍要取消', () => {
    expect(buildCancelConfirm(deadline, deadline + 1)).toEqual({ warn: '本次权益不退回', confirmText: '仍要取消', freeCancel: false });
  });
});

describe('签到码入口判定', () => {
  it('已报名且带 event_id 时可查看', () => {
    expect(isSignCodeOpen({ status: 'signed_up', event_id: 'EV-1' })).toBe(true);
  });
  it('已录取且带 event_id 时可查看', () => {
    expect(isSignCodeOpen({ status: 'admitted', event_id: 'EV-2' })).toBe(true);
  });
  it('event_id 缺失时不展示', () => {
    expect(isSignCodeOpen({ status: 'signed_up', event_id: null })).toBe(false);
    expect(isSignCodeOpen({ status: 'signed_up' })).toBe(false);
  });
  it('非已报名/已录取状态不展示', () => {
    expect(isSignCodeOpen({ status: 'waitlisted', event_id: 'EV-3' })).toBe(false);
    expect(isSignCodeOpen({ status: 'pending', event_id: 'EV-4' })).toBe(false);
  });
  it('提示文案随状态变化', () => {
    expect(signCodeHint({ status: 'admitted', event_id: 'EV-2' }, 1)).toBe('请在开课前 15 分钟查看签到码');
    expect(signCodeHint({ status: 'waitlisted', event_id: null }, 1)).toBe('当前场次暂不支持签到码');
  });
});

describe('resolveServerNow', () => {
  it('优先使用服务端时间', () => {
    expect(resolveServerNow(123456, 999)).toBe(123456);
  });
  it('服务端时间非法时回退', () => {
    expect(resolveServerNow(0, 999)).toBe(999);
    expect(resolveServerNow(Number.NaN, 999)).toBe(999);
  });
  it('无回退时使用当前时间', () => {
    expect(resolveServerNow(0)).toBeGreaterThan(0);
  });
});

describe('格式化工具', () => {
  it('学时保留一位小数', () => {
    expect(formatHours(6.5)).toBe('6.5');
    expect(formatHours(0)).toBe('0.0');
    expect(formatHours(10)).toBe('10.0');
    expect(formatHours(6.55)).toBe('6.6');
  });
  it('非法学时回退为 0.0', () => {
    expect(formatHours(Number.NaN)).toBe('0.0');
  });
  it('时间区间格式正确', () => {
    const start = new Date('2026-12-01T09:30:00+08:00').getTime();
    const end = new Date('2026-12-01T12:00:00+08:00').getTime();
    expect(formatDateTime(start)).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
    expect(formatRange(start, end)).toBe(formatDateTime(start) + ' ~ ' + formatDateTime(end));
  });
  it('分钟倒计时取整', () => {
    expect(minutesUntil(600000, 0)).toBe(10);
    expect(minutesUntil(0, 60000)).toBe(-1);
  });
});

describe('Tab 控制器', () => {
  it('初始状态为空', () => {
    expect(createTabState<number>()).toEqual({ items: [], cursor: null, hasMore: false, loading: false, loaded: false, error: null });
  });
  it('首次加载使用空游标并标记 has_more', async () => {
    const calls: Array<{ tab: string; cursor: string | null }> = [];
    const controller = createTabsController<number>({
      limit: 2,
      fetchPage: async (tab, cursor) => {
        calls.push({ tab, cursor });
        if (cursor === null) return { items: [1, 2], has_more: true, next_cursor: '2' };
        return { items: [3, 4], has_more: false, next_cursor: null };
      },
    });
    const state = await controller.ensureLoaded('pending');
    expect(calls).toEqual([{ tab: 'pending', cursor: null }]);
    expect(state.items).toEqual([1, 2]);
    expect(state.hasMore).toBe(true);
    expect(state.cursor).toBe('2');
    expect(state.loaded).toBe(true);
  });
  it('已加载的 Tab 不重复请求', async () => {
    let count = 0;
    const controller = createTabsController<number>({
      fetchPage: async () => { count += 1; return { items: [1], has_more: false, next_cursor: null }; },
    });
    await controller.ensureLoaded('pending');
    await controller.ensureLoaded('pending');
    expect(count).toBe(1);
  });
  it('触底分页按游标累加', async () => {
    const controller = createTabsController<number>({
      limit: 2,
      fetchPage: async (_tab, cursor) => {
        if (cursor === null) return { items: [1, 2], has_more: true, next_cursor: '2' };
        return { items: [3, 4], has_more: false, next_cursor: null };
      },
    });
    await controller.ensureLoaded('pending');
    const state = await controller.loadMore('pending');
    expect(state.items).toEqual([1, 2, 3, 4]);
    expect(state.hasMore).toBe(false);
    expect(state.cursor).toBe(null);
  });
  it('下拉刷新重置列表并重新从首页拉取', async () => {
    const cursors: Array<string | null> = [];
    const controller = createTabsController<number>({
      limit: 2,
      fetchPage: async (_tab, cursor) => {
        cursors.push(cursor);
        if (cursor === null) return { items: [1, 2], has_more: true, next_cursor: '2' };
        return { items: [3, 4], has_more: false, next_cursor: null };
      },
    });
    await controller.ensureLoaded('pending');
    await controller.loadMore('pending');
    const state = await controller.refresh('pending');
    expect(cursors).toEqual([null, '2', null]);
    expect(state.items).toEqual([1, 2]);
  });
  it('空列表返回空态', async () => {
    const controller = createTabsController<number>({
      fetchPage: async () => ({ items: [], has_more: false, next_cursor: null }),
    });
    const state = await controller.ensureLoaded('records');
    expect(state.items).toEqual([]);
    expect(state.hasMore).toBe(false);
    expect(state.loaded).toBe(true);
  });
  it('请求失败写入 error 且不标记 loaded', async () => {
    const controller = createTabsController<number>({
      fetchPage: async () => { throw new Error('网络异常'); },
    });
    const state = await controller.ensureLoaded('applications');
    expect(state.error).toBe('网络异常');
    expect(state.loaded).toBe(false);
    expect(state.loading).toBe(false);
  });
  it('过期响应被丢弃', async () => {
    type Page = { items: number[]; has_more: boolean; next_cursor: string | null };
    let resolveFirst: (value: Page) => void = () => {};
    let resolveSecond: (value: Page) => void = () => {};
    const first = new Promise<Page>((resolve) => { resolveFirst = resolve; });
    const second = new Promise<Page>((resolve) => { resolveSecond = resolve; });
    const queue: Array<Promise<Page>> = [first, second];
    const controller = createTabsController<number>({
      fetchPage: () => queue.shift() as Promise<Page>,
    });
    const firstCall = controller.ensureLoaded('pending');
    const secondCall = controller.loadMore('pending');
    resolveSecond({ items: [3, 4], has_more: false, next_cursor: null });
    await secondCall;
    resolveFirst({ items: [1, 2], has_more: true, next_cursor: '2' });
    await firstCall;
    expect(controller.getState('pending').items).toEqual([3, 4]);
  });
});

describe('接口层 mock', () => {
  beforeEach(() => { academy.setScenario('member'); });
  it('权益会员统计卡数据', async () => {
    const summary = await academy.fetchSummary();
    expect(summary.is_entitlement_member).toBe(true);
    expect(summary.completed_count).toBe(5);
    expect(summary.hours).toBe(6.5);
    expect(summary.entitlement_left).toBe(4);
    expect(summary.entitlement_total).toBe(8);
  });
  it('非权益会员不下发权益项', async () => {
    academy.setScenario('nonmember');
    const summary = await academy.fetchSummary();
    expect(summary.is_entitlement_member).toBe(false);
    expect(summary.entitlement_total).toBe(0);
  });
  it('空场景三张列表均为空', async () => {
    academy.setScenario('empty');
    const [upcoming, records, applications] = await Promise.all([
      academy.fetchUpcoming(null, 5),
      academy.fetchRecords(null, 5),
      academy.fetchApplications(null, 5),
    ]);
    expect(upcoming.list).toEqual([]);
    expect(records.list).toEqual([]);
    expect(applications.list).toEqual([]);
    expect(upcoming.has_more).toBe(false);
  });
  it('待上课游标分页', async () => {
    const first = await academy.fetchUpcoming(null, 3);
    expect(first.list).toHaveLength(3);
    expect(first.has_more).toBe(true);
    expect(first.next_cursor).toBe('3');
    const second = await academy.fetchUpcoming(first.next_cursor, 3);
    expect(second.list).toHaveLength(3);
    expect(second.next_cursor).toBe('6');
    const third = await academy.fetchUpcoming(second.next_cursor, 3);
    expect(third.list).toHaveLength(2);
    expect(third.has_more).toBe(false);
    expect(third.next_cursor).toBe(null);
  });
  it('取消报名后可撤销', async () => {
    const before = await academy.fetchUpcoming(null, 5);
    const target = before.list[0];
    expect(target.can_cancel).toBe(true);
    const cancelled = await academy.cancelSignup(target.signup_id);
    expect(cancelled.success).toBe(true);
    expect(cancelled.undoable).toBe(true);
    const after = await academy.fetchUpcoming(null, 5);
    expect(after.list[0].status).toBe('cancelled');
    expect(after.list[0].can_cancel).toBe(false);
    const undone = await academy.undoCancel(target.signup_id);
    expect(undone.success).toBe(true);
    const restored = await academy.fetchUpcoming(null, 5);
    expect(restored.list[0].status).toBe('signed_up');
    expect(restored.list[0].can_cancel).toBe(true);
  });
  it('取消不存在的报名返回失败', async () => {
    const result = await academy.cancelSignup('SU-NOT-EXIST');
    expect(result.success).toBe(false);
  });
  it('评价目标按 record_id 查询', async () => {
    const records = await academy.fetchRecords(null, 5);
    const target = records.list.find((item) => item.can_rate);
    const result = await academy.fetchRatingTarget(target.record_id);
    expect(result).not.toBe(null);
    expect(result.record_id).toBe(target.record_id);
  });
});
