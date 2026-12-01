import { load, render } from 'miniprogram-simulate';
import * as path from 'node:path';

const REPO_ROOT = process.cwd();

const TDESIGN: Record<string, string> = {
  't-tag': '/miniprogram_npm/tdesign-miniprogram/tag/tag',
  't-dialog': '/miniprogram_npm/tdesign-miniprogram/dialog/dialog',
  't-steps': '/miniprogram_npm/tdesign-miniprogram/steps/steps',
  't-step-item': '/miniprogram_npm/tdesign-miniprogram/step-item/step-item',
  't-tabs': '/miniprogram_npm/tdesign-miniprogram/tabs/tabs',
  't-tab-panel': '/miniprogram_npm/tdesign-miniprogram/tab-panel/tab-panel',
  't-empty': '/miniprogram_npm/tdesign-miniprogram/empty/empty',
};

function loadComp(relative: string, tagName: string) {
  const abs = path.join(REPO_ROOT, relative);
  return load(abs, tagName, { rootPath: REPO_ROOT, usingComponents: TDESIGN });
}

/** 等待若干轮宏任务，让 mock 接口的 setTimeout(0) 链全部落地。 */
async function flush(ticks = 12) {
  for (let i = 0; i < ticks; i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
}

/** 加载页面、挂载并触发 onLoad，返回实例与渲染结果。 */
async function renderPage(scenario: string, extra: Record<string, string> = {}): Promise<{ comp: any; inst: any }> {
  const id = loadComp('pages/academy/mine/index', 'mine-page');
  const comp = render(id, {});
  comp.attach(document.body);
  const inst: any = comp.instance;
  inst.onLoad(Object.assign({ scenario }, extra));
  await flush();
  return { comp, inst };
}
import { describe, expect, it } from 'vitest';

describe('会员场景：我的学习页端到端', () => {
  it('三个 Tab 均渲染有数据列表', async () => {
    const { comp, inst } = await renderPage('member');
    expect(comp.data.tabs.pending.items).toHaveLength(5);
    expect(comp.data.tabs.pending.hasMore).toBe(true);
    inst.onTabChange({ detail: { value: 'records' } });
    await flush();
    expect(comp.data.tabs.records.items).toHaveLength(5);
    inst.onTabChange({ detail: { value: 'applications' } });
    await flush();
    expect(comp.data.tabs.applications.items).toHaveLength(3);
    const text = comp.dom.textContent;
    expect(text).toContain('待上课');
    expect(text).toContain('学习记录');
    expect(text).toContain('我的申请');
    expect(text).toContain('客户关系管理实务');
    expect(text).toContain('查看签到码');
    expect(text).toContain('取消报名');
  });

  it('触底加载按游标追加下一页，下拉刷新重置为首页', async () => {
    const { comp, inst } = await renderPage('member');
    expect(comp.data.tabs.pending.items).toHaveLength(5);
    inst.onReachBottom();
    await flush();
    expect(comp.data.tabs.pending.items).toHaveLength(8);
    expect(comp.data.tabs.pending.hasMore).toBe(false);
    await inst.onPullDownRefresh();
    await flush();
    expect(comp.data.tabs.pending.items).toHaveLength(5);
    expect(comp.data.tabs.pending.hasMore).toBe(true);
  });

  it('已过免费取消时间时弹窗出现权益不退回提示且按钮改为仍要取消', async () => {
    const { comp, inst } = await renderPage('member');
    const serverNow = comp.data.server_now;
    inst.onCancel({
      detail: { signup_id: 'SU-2044-001', course_name: '客户关系管理实务', free_cancel_deadline: serverNow - 1000 },
    });
    await flush(2);
    expect(comp.data.cancel.visible).toBe(true);
    expect(comp.data.cancel.warn).toBe('本次权益不退回');
    expect(comp.data.cancel.confirm_text).toBe('仍要取消');
    const text = comp.dom.textContent;
    expect(text).toContain('本次权益不退回');
  });

  it('免费取消窗口内弹窗不出现权益不退回提示', async () => {
    const { comp, inst } = await renderPage('member');
    const serverNow = comp.data.server_now;
    inst.onCancel({
      detail: { signup_id: 'SU-2044-002', course_name: '数据分析入门', free_cancel_deadline: serverNow + 1000 },
    });
    await flush(2);
    expect(comp.data.cancel.visible).toBe(true);
    expect(comp.data.cancel.warn).toBe('');
    expect(comp.data.cancel.confirm_text).toBe('确认取消');
  });

  it('确认取消后卡片转为已取消并可在窗口内撤销', async () => {
    const { comp, inst } = await renderPage('member');
    inst.onCancel({
      detail: { signup_id: 'SU-2044-001', course_name: '客户关系管理实务', free_cancel_deadline: comp.data.server_now + 1000 },
    });
    await flush(2);
    inst.onConfirmCancel();
    await flush();
    expect(comp.data.tabs.pending.items[0].status).toBe('cancelled');
    expect(comp.data.tabs.pending.items[0].can_cancel).toBe(false);
    expect(comp.data.undo.visible).toBe(true);
    inst.onUndo({ detail: { signup_id: 'SU-2044-001' } });
    await flush();
    expect(comp.data.tabs.pending.items[0].status).toBe('signed_up');
    expect(comp.data.tabs.pending.items[0].can_cancel).toBe(true);
    expect(comp.data.undo.visible).toBe(false);
  });

  it('权益会员统计卡渲染权益剩余门数与学时', async () => {
    const { comp } = await renderPage('member');
    expect(comp.data.summary_view.is_entitlement_member).toBe(true);
    expect(comp.data.summary_view.completed_count).toBe(5);
    expect(comp.data.summary_view.hours_text).toBe('6.5');
    expect(comp.data.summary_view.entitlement_left).toBe(4);
    expect(comp.data.summary_view.entitlement_total).toBe(8);
    const text = comp.dom.textContent;
    expect(text).toContain('本会籍期已完成门数');
    expect(text).toContain('累计学时（小时）');
    expect(text).toContain('权益剩余门数');
    expect(text).toContain('4 / 8');
    expect(text).toContain('6.5');
  });

  it('onReady 依据入口参数 tab 切换到目标 Tab', async () => {
    const { comp, inst } = await renderPage('member', { tab: 'records' });
    expect(comp.data.active_tab).toBe('pending');
    inst.onReady();
    await flush();
    expect(comp.data.active_tab).toBe('records');
    expect(comp.data.tabs.records.items).toHaveLength(5);
  });

  it('入口参数 cancel_signup_id 走真实 onCancel 打开权益不退回弹窗', async () => {
    const { comp } = await renderPage('member', { cancel_signup_id: 'SU-2044-001' });
    expect(comp.data.cancel.visible).toBe(true);
    expect(comp.data.cancel.signup_id).toBe('SU-2044-001');
    expect(comp.data.cancel.warn).toBe('本次权益不退回');
    expect(comp.data.cancel.confirm_text).toBe('仍要取消');
    expect(comp.dom.textContent).toContain('本次权益不退回');
  });
});