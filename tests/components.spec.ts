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
async function renderPage(scenario: string): Promise<{ comp: any; inst: any }> {
  const id = loadComp('pages/academy/mine/index', 'mine-page');
  const comp = render(id, {});
  comp.attach(document.body);
  const inst: any = comp.instance;
  inst.onLoad({ scenario });
  await flush();
  return { comp, inst };
}
import { describe, expect, it } from 'vitest';

describe('cancel-dialog 组件', () => {
  it('渲染权益不退回警示行并绑定主按钮文案', () => {
    const id = loadComp('components/cancel-dialog/index', 'cancel-dialog');
    const comp = render(id, { visible: true, warn: '本次权益不退回', confirm_text: '仍要取消', cancel_text: '再想想' });
    comp.attach(document.body);
    expect(comp.dom.textContent).toContain('本次权益不退回');
    expect(comp.data.confirm_text).toBe('仍要取消');
    expect(comp.data.cancel_text).toBe('再想想');
  });
});

describe('stat-card 组件', () => {
  it('按 is_entitlement_member 决定是否渲染权益项', () => {
    const id = loadComp('components/stat-card/index', 'stat-card');
    const member = render(id, {
      completed_count: 5,
      hours: 6.5,
      is_entitlement_member: true,
      entitlement_left: 4,
      entitlement_total: 8,
    });
    member.attach(document.body);
    expect(member.dom.textContent).toContain('权益剩余门数');
    expect(member.dom.textContent).toContain('4 / 8');
    const id2 = loadComp('components/stat-card/index', 'stat-card');
    const nonmember = render(id2, {
      completed_count: 2,
      hours: 3,
      is_entitlement_member: false,
      entitlement_left: 0,
      entitlement_total: 0,
    });
    nonmember.attach(document.body);
    expect(nonmember.dom.textContent).not.toContain('权益剩余门数');
  });
});

describe('签到码入口：event_id 缺失时不渲染按钮', () => {
  function makeLesson(eventId: string | null, overrides: Record<string, unknown> = {}) {
    return Object.assign({
      signup_id: 'SU-2044-001',
      course_name: '客户关系管理实务',
      session_label: '第 3 期 · 周六 09:30',
      start_at: 1796227200000,
      end_at: 1796238000000,
      venue_name: '云帆学习中心 · 3 层 301',
      status: 'signed_up',
      event_id: eventId,
      free_cancel_deadline: 1796054400000,
      can_cancel: true,
      instructor_name: '苏砚',
      is_instructor: false,
    }, overrides);
  }
  it('有 event_id 时渲染查看签到码按钮', () => {
    const id = loadComp('components/lesson-card/index', 'lesson-card');
    const comp = render(id, { item: makeLesson('EV-2044-001'), server_now: 0, undo_visible: false });
    comp.attach(document.body);
    expect(comp.dom.textContent).toContain('查看签到码');
    expect(comp.dom.textContent).toContain('取消报名');
  });
  it('event_id 缺失时不渲染查看签到码按钮', () => {
    const id = loadComp('components/lesson-card/index', 'lesson-card');
    const comp = render(id, { item: makeLesson(null), server_now: 0, undo_visible: false });
    comp.attach(document.body);
    expect(comp.dom.textContent).not.toContain('查看签到码');
    expect(comp.dom.textContent).toContain('取消报名');
  });
  it('已取消场次不渲染取消报名按钮', () => {
    const id = loadComp('components/lesson-card/index', 'lesson-card');
    const comp = render(id, {
      item: makeLesson(null, { status: 'cancelled', can_cancel: false }),
      server_now: 0,
      undo_visible: false,
    });
    comp.attach(document.body);
    const text = comp.dom.textContent;
    expect(text).not.toContain('取消报名');
    expect(text).toContain('已取消');
  });
});