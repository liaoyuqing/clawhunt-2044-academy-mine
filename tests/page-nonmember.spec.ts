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

describe('非权益会员：统计卡不显示权益项', () => {
  it('非权益会员统计卡不渲染权益项', async () => {
    const { comp } = await renderPage('nonmember');
    expect(comp.data.summary_view.is_entitlement_member).toBe(false);
    expect(comp.data.summary_view.entitlement_total).toBe(0);
    const text = comp.dom.textContent;
    expect(text).toContain('本会籍期已完成门数');
    expect(text).not.toContain('权益剩余门数');
    expect(text).not.toContain('4 / 8');
  });
});