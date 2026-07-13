const api = require('../../utils/api.js')

Page({
  data: {
    content: '',
    contact: ''
  },
  
  onContentInput(e) {
    this.setData({ content: e.detail.value })
  },
  
  onContactInput(e) {
    this.setData({ contact: e.detail.value })
  },
  
  onSubmit() {
    const { content, contact } = this.data
    if (!content) {
      wx.showToast({ title: '请输入反馈内容', icon: 'none' })
      return
    }
    if (!contact) {
      wx.showToast({ title: '请输入联系方式', icon: 'none' })
      return
    }
    
    api.submitFeedback(content, contact).then(() => {
      wx.showToast({ title: '提交成功', icon: 'success' })
      setTimeout(() => {
        wx.navigateBack()
      }, 1000)
    })
  }
})