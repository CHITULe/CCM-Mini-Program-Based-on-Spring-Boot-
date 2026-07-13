const api = require('../../utils/api.js')
const util = require('../../utils/util.js')

Page({
  data: {
    activities: [],
    API_BASE: 'http://10.13.5.22:8080'
  },

  onLoad() {
    this.loadFavorites()
  },

  onShow() {
    this.loadFavorites()
  },

  // 处理图片URL，将相对路径转为完整URL
  fixAvatarUrl(avatar) {
    if (avatar && !avatar.startsWith('http')) {
      return this.data.API_BASE + avatar
    }
    return avatar
  },

  loadFavorites() {
    wx.showLoading({ title: '加载中...' })
    api.getMyFavorites().then(data => {
      wx.hideLoading()
      // 使用Map去重
      const uniqueMap = new Map()
      ;(data || []).forEach(item => {
        if (!uniqueMap.has(item.id)) {
          // 优先使用社团头像，否则用活动封面，最后用默认图片
          const cover = item.clubAvatar 
            ? this.fixAvatarUrl(item.clubAvatar)
            : (item.cover ? this.fixAvatarUrl(item.cover) : '/images/default-club.png')
          uniqueMap.set(item.id, {
            ...item,
            cover: cover,
            startTime: util.formatTime(item.startTime)
          })
        }
      })
      const activities = Array.from(uniqueMap.values())
      this.setData({ activities })
    }).catch(err => {
      wx.hideLoading()
      wx.showToast({ title: '加载失败', icon: 'none' })
    })
  },

  onDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: '/pages/activity/detail?id=' + id })
  },

  onCancel(e) {
    const activityId = e.currentTarget.dataset.id
    wx.showModal({
      title: '提示',
      content: '确定要取消收藏吗？',
      success: (res) => {
        if (res.confirm) {
          api.removeFavorite(activityId).then(() => {
            wx.showToast({ title: '已取消', icon: 'success' })
            this.loadFavorites()
          }).catch(err => {
            wx.showToast({ title: '操作失败', icon: 'none' })
          })
        }
      }
    })
  },

  goExplore() {
    wx.reLaunch({ url: '/pages/index/index' })
  }
})
