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
    api.getMyApplies().then(data => {
      wx.hideLoading()
      const applies = (data || []).map(item => ({
        ...item,
        createTime: util.formatTime(item.createTime)
      }))
      this.setData({ applies })
    }).catch(err => {
      wx.hideLoading()
    })
  },
  
  onDelete(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '提示',
      content: '确定要删除该申请记录吗？',
      success: (res) => {
        if (res.confirm) {
          api.deleteApply(id).then(() => {
            wx.showToast({ title: '已删除', icon: 'success' })
            this.loadApplies()
          }).catch(err => {
            wx.showToast({ title: '删除失败', icon: 'none' })
          })
        }
      }
    })
  },
  
  onPullDownRefresh() {
    this.loadApplies().then(() => {
      wx.stopPullDownRefresh()
    })
  }
})