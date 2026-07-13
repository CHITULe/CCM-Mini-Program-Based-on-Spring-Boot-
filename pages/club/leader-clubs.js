const api = require('../../utils/api.js')
const app = getApp()

Page({
  data: {
    clubs: []
  },

  onLoad() {
    this.loadMyClubs()
  },

  onShow() {
    this.loadMyClubs()
  },

  loadMyClubs() {
    api.getMyClubs().then(data => {
      // 筛选出自己是社长的社团
      const leaderClubs = data.filter(item => item.role === 'LEADER')
      // 同时获取作为社团成员的社团（包含详细信息）
      api.getClubList().then(allClubs => {
        const userId = app.globalData.userInfo?.id
        const myClubs = allClubs.filter(c => c.leaderId === userId)
        this.setData({ clubs: myClubs })
      }).catch(() => {
        this.setData({ clubs: leaderClubs })
      })
    }).catch(err => {
      wx.showToast({ title: '加载失败', icon: 'none' })
    })
  },

  onManage(e) {
    const { id, name } = e.currentTarget.dataset
    wx.navigateTo({ url: '/pages/club/manage?clubId=' + id })
  }
})
