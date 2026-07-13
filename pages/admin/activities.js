const api = require('../../utils/api.js')
const util = require('../../utils/util.js')

Page({
  data: {
    activities: [],
    tab: 'pending',
    pendingCount: 0,
    allActivities: []
  },

  onShow() {
    this.loadAllActivities()
  },

  loadAllActivities() {
    wx.showLoading({ title: '加载中...' })
    api.getAllActivities().then(data => {
      wx.hideLoading()
      // 使用Map去重
      const uniqueMap = new Map()
      ;(data || []).forEach(item => {
        if (!uniqueMap.has(item.id)) {
          uniqueMap.set(item.id, {
            ...item,
            startTime: util.formatTime(item.startTime)
          })
        }
      })
      const all = Array.from(uniqueMap.values())
      this.setData({ allActivities: all })
      this.filterActivities()
    }).catch(err => {
      wx.hideLoading()
      console.error('加载失败:', err)
    })
  },

  filterActivities() {
    const all = this.data.allActivities
    const pending = all.filter(a => a.status === 'PENDING')
    const published = all.filter(a => a.status === 'PUBLISHED')
    
    this.setData({
      pendingCount: pending.length,
      activities: this.data.tab === 'pending' ? pending : published
    })
  },

  switchTab(e) {
    const tab = e.currentTarget.dataset.tab
    this.setData({ tab })
    this.filterActivities()
  },

  onApprove(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '提示',
      content: '确定通过该活动吗？',
      success: (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '处理中...' })
          api.approveActivity(id).then(() => {
            wx.hideLoading()
            wx.showToast({ title: '审核通过', icon: 'success' })
            this.loadAllActivities()
          }).catch(err => {
            wx.hideLoading()
            wx.showToast({ title: '操作失败', icon: 'none' })
          })
        }
      }
    })
  },

  onDelete(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '提示',
      content: '确定删除该活动吗？',
      success: (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '处理中...' })
          api.request('/activity/delete?id=' + id, 'DELETE').then(() => {
            wx.hideLoading()
            wx.showToast({ title: '删除成功', icon: 'success' })
            this.loadAllActivities()
          }).catch(err => {
            wx.hideLoading()
            wx.showToast({ title: '删除失败', icon: 'none' })
          })
        }
      }
    })
  }
})
