/** 取消报名二次确认弹窗：已过免费取消时间时正文追加权益不退回提示，主按钮改为「仍要取消」。 */
Component({
  properties: {
    visible: { type: Boolean, value: false },
    title: { type: String, value: '取消报名确认' },
    warn: { type: String, value: '' },
    confirm_text: { type: String, value: '确认取消' },
    cancel_text: { type: String, value: '再想想' },
  },
  methods: {
    onConfirm() {
      this.triggerEvent('confirm');
    },
    onCancel() {
      this.triggerEvent('cancel');
    },
    onClose() {
      this.triggerEvent('close');
    },
  },
});
