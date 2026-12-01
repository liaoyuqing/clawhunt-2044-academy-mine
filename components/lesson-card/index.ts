import { formatRange } from '../../utils/format';
import { CANCELLED_LABEL, isSignCodeOpen, signCodeHint, STATUS_MAP, StatusMeta } from '../../utils/signup';

interface LessonItem {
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

/** 待上课卡片：状态标签、签到码入口、取消报名入口。 */
Component({
  properties: {
    item: { type: Object, value: {} },
    server_now: { type: Number, value: 0 },
    undo_visible: { type: Boolean, value: false },
  },
  data: {
    status_label: '',
    status_theme: 'default',
    time_range: '',
    sign_code_open: false,
    sign_hint: '',
    cancelled: false,
  },
  observers: {
    'item, server_now'() {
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
      const item = this.data.item as LessonItem;
      if (!item || !item.signup_id) return;
      const cancelled = item.status === 'cancelled';
      const meta: StatusMeta | undefined = cancelled ? undefined : STATUS_MAP[item.status as keyof typeof STATUS_MAP];
      this.setData({
        cancelled,
        status_label: cancelled ? CANCELLED_LABEL : (meta ? meta.label : item.status),
        status_theme: cancelled ? 'default' : (meta ? meta.theme : 'default'),
        time_range: formatRange(item.start_at, item.end_at),
        sign_code_open: !cancelled && isSignCodeOpen(item),
        sign_hint: signCodeHint(item, this.data.server_now),
      });
    },
    onSignCode() {
      const item = this.data.item as LessonItem;
      if (!isSignCodeOpen(item)) {
        wx.showToast({ title: signCodeHint(item, this.data.server_now), icon: 'none' });
        return;
      }
      this.triggerEvent('signcode', { signup_id: item.signup_id, event_id: item.event_id });
    },
    onCancel() {
      const item = this.data.item as LessonItem;
      this.triggerEvent('cancel', {
        signup_id: item.signup_id,
        course_name: item.course_name,
        free_cancel_deadline: item.free_cancel_deadline,
      });
    },
    onUndo() {
      const item = this.data.item as LessonItem;
      this.triggerEvent('undo', { signup_id: item.signup_id });
    },
  },
});
