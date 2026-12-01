import { formatDateTime } from '../../utils/format';

interface StageDef {
  key: string;
  title: string;
  content: string;
}

const STAGE_DEFS: StageDef[] = [
  { key: 'submitted', title: '提交申请', content: '申请已提交，等待审核' },
  { key: 'reviewing', title: '资格审核', content: '工作人员正在审核' },
  { key: 'admitted', title: '录取确认', content: '已录取，等待确认' },
  { key: 'finished', title: '完成入学', content: '已入学，流程结束' },
];

const STAGE_LABEL: Record<string, string> = {
  submitted: '审核中',
  reviewing: '审核中',
  admitted: '已录取',
  finished: '已完成',
};

interface ApplicationItem {
  application_id: string;
  camp_name: string;
  submitted_at: number;
  stage: string;
  stage_index: number;
  stage_total: number;
  can_reapply: boolean;
}

/** 我的申请条目：展示申请阶段步骤条。 */
Component({
  properties: {
    item: { type: Object, value: {} },
  },
  data: {
    stage_label: '',
    submitted_text: '',
    current: 1,
    steps: [] as Array<{ title: string; content: string; status: string }>,
  },
  observers: {
    item() {
      this.recompute();
    },
  },
  lifetimes: {
    attached() {
      this.recompute();
    },
  },
  methods: {
    recompute() {
      const item = this.data.item as ApplicationItem;
      if (!item || !item.application_id) return;
      const total = STAGE_DEFS.length;
      const raw = Number(item.stage_index) || 1;
      const current = Math.max(1, Math.min(raw, total));
      const steps = STAGE_DEFS.map((def, index) => {
        const order = index + 1;
        const status = order < current ? 'finish' : order === current ? 'process' : 'wait';
        return { title: def.title, content: def.content, status };
      });
      this.setData({
        stage_label: STAGE_LABEL[item.stage] || item.stage,
        submitted_text: formatDateTime(item.submitted_at),
        current,
        steps,
      });
    },
    onReapply() {
      const item = this.data.item as ApplicationItem;
      this.triggerEvent('reapply', { application_id: item.application_id, camp_name: item.camp_name });
    },
  },
});
