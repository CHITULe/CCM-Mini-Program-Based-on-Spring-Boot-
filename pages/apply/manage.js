const api = require('../../utils/api.js')
const util = require('../../utils/util.js')

Page({
  data: {
    tab: 'pending',
    applies: [],
    allApplies: [],
    pendingCount: 0
  },

  onShow() {
    this.loadApplies()
  },

  loadApplies() {
    wx.showLoading({ title: '加载中...' })
    api.getLeaderApplies().then(data => {
      wx.hideLoading()
      const allApplies = (data || []).map(item => ({
        ...item,
        createTime: util.formatTime(item.createTime)
      }))
      const pendingCount = allApplies.filter(item => item.status === 'PENDING').length
      this.setData({ allApplies, pendingCount })
      this.filterApplies()
    }).catch(err => {
      wx.hideLoading()
      console.error('加载失败', err)
      wx.showToast({ title: '加载失败', icon: 'none' })
    })
  },

  filterApplies() {
    const statusMap = {
      'pending': 'PENDING',
      'approved': 'APPROVED',
      'rejected': 'REJECTED'
    }
    const filtered = this.data.allApplies.filter(item => item.status === statusMap[this.data.tab])
    this.setData({ applies: filtered })
  },

  switchTab(e) {
    this.setData({ tab: e.currentTarget.dataset.tab })
    this.filterApplies()
  },

  onApprove(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '确认通过',
      content: '确定要通过该申请吗？',
      success: (res) => {
        if (res.confirm) {
          this.reviewApply(id, 'APPROVED')
        }
      }
    })
  },

  onReject(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '确认拒绝',
      content: '确定要拒绝该申请吗？',
      success: (res) => {
        if (res.confirm) {
          this.reviewApply(id, 'REJECTED')
        }
      }
    })
  },

  reviewApply(id, status) {
    api.reviewApply(id, status).then(() => {
      wx.showToast({ title: status === 'APPROVED' ? '已通过' : '已拒绝', icon: 'success' })
      this.loadApplies()
    }).catch(err => {
      wx.showToast({ title: '操作失败', icon: 'none' })
    })
  }
})
