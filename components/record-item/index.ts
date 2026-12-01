import { formatDateTime } from '../../utils/format';

interface RecordStatusMeta {
  label: string;
  theme: 'success' | 'warning' | 'primary' | 'default';
}

const RECORD_STATUS_MAP: Record<string, RecordStatusMeta> = {
  completed: { label: '已完成', theme: 'success' },
  partial: { label: '部分完成', theme: 'warning' },
  unfinished: { label: '未完成', theme: 'default' },
};

interface RecordItem {
  record_id: string;
  course_name: string;
  session_label: string;
  finished_at: number;
  duration_minutes: number;
  status: string;
  can_rate: boolean;
  rated: boolean;
}

/** 学习记录条目：展示完成情况，未评价时给出去评价入口。 */
Component({
  properties: {
    item: { type: Object, value: {} },
  },
  data: {
    status_label: '',
    status_theme: 'default',
    duration_text: '',
    finished_text: '',
    action_text: '已评价',
    action_disabled: true,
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
      const item = this.data.item as RecordItem;
      if (!item || !item.record_id) return;
      const meta = RECORD_STATUS_MAP[item.status] || { label: item.status, theme: 'default' as const };
      const minutes = Number(item.duration_minutes) || 0;
      const durationText = minutes >= 60 ? Math.floor(minutes / 60) + ' 小时' : minutes + ' 分钟';
      this.setData({
        status_label: meta.label,
        status_theme: meta.theme,
        duration_text: durationText,
        finished_text: formatDateTime(item.finished_at),
        action_text: item.can_rate ? '去评价' : '已评价',
        action_disabled: !item.can_rate,
      });
    },
    onAction() {
      const item = this.data.item as RecordItem;
      if (!item.can_rate) return;
      this.triggerEvent('rate', { record_id: item.record_id, course_name: item.course_name });
    },
  },
});
