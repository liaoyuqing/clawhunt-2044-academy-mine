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

describe('空场景：三个 Tab 独立空态', () => {
  it('空场景下三个 Tab 均渲染各自独立空态', async () => {
    const { comp, inst } = await renderPage('empty');
    expect(comp.data.tabs.pending.items).toEqual([]);
    expect(comp.dom.textContent).toContain('暂无待上课的场次');
    inst.onTabChange({ detail: { value: 'records' } });
    await flush();
    expect(comp.data.tabs.records.items).toEqual([]);
    expect(comp.dom.textContent).toContain('暂无学习记录');
    inst.onTabChange({ detail: { value: 'applications' } });
    await flush();
    expect(comp.data.tabs.applications.items).toEqual([]);
    expect(comp.dom.textContent).toContain('暂无申请记录');
  });
});