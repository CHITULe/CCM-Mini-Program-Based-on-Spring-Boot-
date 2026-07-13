const api = require('../../utils/api.js')
const util = require('../../utils/util.js')

Page({
  data: {
    applies: []
  },
  
  onShow() {
    this.loadApplies()
  },
  
  loadApplies() {
    wx.showLoading({ title: '加载中...' })
    api.getPendingApplies().then(data => {
      wx.hideLoading()
      const applies = (data || []).map(item => ({
        ...item,
        createTime: util.formatTime(item.createTime)
      }))
      this.setData({ applies })
    }).catch(err => {
      wx.hideLoading()
      console.error('加载失败:', err)
    })
  },
  
  onApprove(e) {
    const id = e.currentTarget.dataset.id
    this.reviewApply(id, 'APPROVED')
  },
  
  onReject(e) {
    const id = e.currentTarget.dataset.id
    this.reviewApply(id, 'REJECTED')
  },
  
  reviewApply(id, status) {
    wx.showLoading({ title: '处理中...' })
    api.reviewApply(id, status).then(() => {
      wx.hideLoading()
      wx.showToast({ title: status === 'APPROVED' ? '已通过' : '已拒绝', icon: 'success' })
      this.loadApplies()
    }).catch(err => {
      wx.hideLoading()
      console.error('处理失败:', err)
    })
  },
  
  onPullDownRefresh() {
    this.loadApplies().then(() => {
      wx.stopPullDownRefresh()
    })
  }
})