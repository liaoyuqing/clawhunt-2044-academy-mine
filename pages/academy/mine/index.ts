import { createTabsController, TabsController } from '../../../hooks/useTabs';
import * as academy from '../../../services/academy';
import { AcademySummary, AcademyUpcoming } from '../../../services/academy';
import { buildCancelConfirm, CANCELLED_STATUS, UNDO_WINDOW_MS } from '../../../utils/signup';
import { formatHours } from '../../../utils/format';
import { MockScenario } from '../../../mocks/academy';

type TabKey = 'pending' | 'records' | 'applications';

const TAB_KEYS: TabKey[] = ['pending', 'records', 'applications'];

function emptyTabState() {
  return { items: [] as unknown[], hasMore: false, loading: false, loaded: false, error: null as string | null, cursor: null as string | null };
}

Page({
  data: {
    scenario: 'member',
    active_tab: 'pending' as TabKey,
    server_now: 0,
    summary_view: {
      completed_count: 0,
      hours: 0,
      hours_text: '0.0',
      is_entitlement_member: false,
      entitlement_left: 0,
      entitlement_total: 0,
    },
    tabs: {
      pending: emptyTabState(),
      records: emptyTabState(),
      applications: emptyTabState(),
    },
    cancel: { visible: false, signup_id: '', course_name: '', warn: '', confirm_text: '确认取消' },
    undo: { visible: false, signup_id: '' },
  },

  onLoad(options: Record<string, string | undefined> | undefined) {
    console.log('[mine-load] ' + JSON.stringify(options));
    const scenario = options && options.scenario ? options.scenario : 'member';
    const requested = options && options.tab && TAB_KEYS.indexOf(options.tab as TabKey) > -1 ? options.tab as TabKey : 'pending';
    academy.setScenario(scenario as MockScenario);
    const controller: TabsController<any> = createTabsController({
      limit: 5,
      fetchPage: (tab: string, cursor: string | null, limit: number) => {
        const toPage = (page: { list: unknown[]; has_more: boolean; next_cursor: string | null }) => ({
          items: page.list,
          has_more: page.has_more,
          next_cursor: page.next_cursor,
        });
        if (tab === 'pending') return academy.fetchUpcoming(cursor, limit).then(toPage);
        if (tab === 'records') return academy.fetchRecords(cursor, limit).then(toPage);
        return academy.fetchApplications(cursor, limit).then(toPage);
      },
    });
    (this as any)._controller = controller;
    (this as any)._requestedTab = requested;
    this.setData({ scenario, active_tab: 'pending' });
    this.loadSummary();
    controller.ensureLoaded(requested).then(() => {
      this.syncTab(requested);
      console.log('[mine-ready] scenario=' + scenario + ' tab=' + requested + ' pending=' + controller.getState('pending').items.length + ' records=' + controller.getState('records').items.length + ' applications=' + controller.getState('applications').items.length);
      const cancelId = options && options.cancel_signup_id;
      if (cancelId) {
        const state = controller.getState('pending');
        const entry = (state.items as AcademyUpcoming[]).find((item) => item.signup_id === cancelId);
        if (entry) {
          this.onCancel({
            detail: {
              signup_id: entry.signup_id,
              course_name: entry.course_name,
              free_cancel_deadline: entry.free_cancel_deadline,
            },
          });
        }
      }
    });
  },

  onReady() {
    const requested = (this as any)._requestedTab as TabKey | undefined;
    if (requested && requested !== this.data.active_tab) {
      this.setData({ active_tab: requested });
    }
  },

  onUnload() {
    const timer = (this as any)._undoTimer as number;
    if (timer) clearTimeout(timer);
  },

  async loadSummary() {
    const summary: AcademySummary = await academy.fetchSummary();
    const view = {
      completed_count: summary.completed_count,
      hours: summary.hours,
      hours_text: formatHours(summary.hours),
      is_entitlement_member: summary.is_entitlement_member,
      entitlement_left: summary.entitlement_left,
      entitlement_total: summary.entitlement_total,
    };
    this.setData({ server_now: summary.server_time, summary_view: view });
  },

  syncTab(tab: TabKey) {
    const controller = (this as any)._controller as TabsController<any>;
    const state = controller.getState(tab);
    this.setData({
      ['tabs.' + tab]: {
        items: state.items,
        hasMore: state.hasMore,
        loading: state.loading,
        loaded: state.loaded,
        error: state.error,
        cursor: state.cursor,
      },
    });
  },

  async onTabChange(event: { detail: { value?: string } } | string) {
    const detail = typeof event === 'string' ? null : event.detail;
    const raw = detail && detail.value !== undefined ? detail.value : (typeof event === 'string' ? event : '');
    const tab = TAB_KEYS.indexOf(raw as TabKey) > -1 ? (raw as TabKey) : this.data.active_tab;
    if (tab === this.data.active_tab) return;
    this.setData({ active_tab: tab });
    const controller = (this as any)._controller as TabsController<any>;
    controller.ensureLoaded(tab).then(() => this.syncTab(tab));
  },

  async onPullDownRefresh() {
    await this.loadSummary();
    const controller = (this as any)._controller as TabsController<any>;
    const tab = this.data.active_tab;
    await controller.refresh(tab);
    this.syncTab(tab);
    wx.stopPullDownRefresh();
  },

  async onReachBottom() {
    const controller = (this as any)._controller as TabsController<any>;
    const tab = this.data.active_tab;
    const state = controller.getState(tab);
    if (!state.hasMore || state.loading) return;
    await controller.loadMore(tab);
    this.syncTab(tab);
  },

  onSignCode(event: { detail: { signup_id: string; event_id: string | null } }) {
    const detail = event.detail;
    wx.showModal({
      title: '查看签到码',
      content: '场次 ' + detail.signup_id + ' 的签到码为 ' + (detail.event_id || '暂未生成'),
      showCancel: false,
      confirmText: '知道了',
    });
  },

  onCancel(event: { detail: { signup_id: string; course_name: string; free_cancel_deadline: number } }) {
    const detail = event.detail;
    const decision = buildCancelConfirm(detail.free_cancel_deadline, this.data.server_now);
    this.setData({
      cancel: {
        visible: true,
        signup_id: detail.signup_id,
        course_name: detail.course_name,
        warn: decision.warn,
        confirm_text: decision.confirmText,
      },
    });
  },

  onConfirmCancel() {
    const signupId = this.data.cancel.signup_id;
    this.setData({ 'cancel.visible': false });
    academy.cancelSignup(signupId).then((result) => {
      if (!result.success) {
        wx.showToast({ title: result.message, icon: 'none' });
        return;
      }
      this.applyCancelled(signupId, result.undoable);
      wx.showToast({ title: result.message, icon: 'none' });
    });
  },

  applyCancelled(signupId: string, undoable: boolean) {
    const controller = (this as any)._controller as TabsController<any>;
    const state = controller.getState('pending');
    const items = (state.items as AcademyUpcoming[]).map((entry) => {
      if (entry.signup_id !== signupId) return entry;
      return Object.assign({}, entry, { status: CANCELLED_STATUS, can_cancel: false, event_id: null });
    });
    controller.setState('pending', { items });
    this.syncTab('pending');
    if (undoable) {
      this.setData({ undo: { visible: true, signup_id: signupId } });
      const timer = setTimeout(() => {
        this.setData({ undo: { visible: false, signup_id: '' } });
      }, UNDO_WINDOW_MS);
      (this as any)._undoTimer = timer;
    }
  },

  onUndo(event: { detail: { signup_id: string } }) {
    const signupId = event.detail.signup_id;
    const timer = (this as any)._undoTimer as number;
    if (timer) clearTimeout(timer);
    academy.undoCancel(signupId).then((result) => {
      if (!result.success) {
        wx.showToast({ title: result.message, icon: 'none' });
        return;
      }
      const controller = (this as any)._controller as TabsController<any>;
      const state = controller.getState('pending');
      const items = (state.items as AcademyUpcoming[]).map((entry) => {
        if (entry.signup_id !== signupId) return entry;
        return Object.assign({}, entry, { status: 'signed_up', can_cancel: true });
      });
      controller.setState('pending', { items });
      this.syncTab('pending');
      this.setData({ undo: { visible: false, signup_id: '' } });
      wx.showToast({ title: '已撤销取消', icon: 'none' });
    });
  },

  onCloseCancel() {
    this.setData({ 'cancel.visible': false });
  },

  onRate(event: { detail: { record_id: string; course_name: string } }) {
    wx.showToast({ title: '正在打开 ' + event.detail.course_name + ' 的评价页', icon: 'none' });
  },
  onReapply(event: { detail: { application_id: string; camp_name: string } }) {
    wx.showToast({ title: '正在打开 ' + event.detail.camp_name + ' 的申请页', icon: 'none' });
  },
});