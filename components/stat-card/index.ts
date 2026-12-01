import { formatHours } from '../../utils/format';

/** 顶部统计卡：已完成门数 / 累计学时 / 权益剩余（仅权益会员渲染权益项）。 */
Component({
  properties: {
    completed_count: { type: Number, value: 0 },
    hours: { type: Number, value: 0 },
    hours_text: { type: String, value: '' },
    is_entitlement_member: { type: Boolean, value: false },
    entitlement_left: { type: Number, value: 0 },
    entitlement_total: { type: Number, value: 0 },
  },
  data: {
    hours_text: '',
  },
  observers: {
    hours(value: number) {
      this.setData({ hours_text: formatHours(value) });
    },
  },
  lifetimes: {
    attached() {
      const hours = this.properties.hours as number;
      this.setData({ hours_text: formatHours(hours) });
    },
  },
});
