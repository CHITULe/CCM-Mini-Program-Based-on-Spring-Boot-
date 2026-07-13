const api = require('../../utils/api.js')
const util = require('../../utils/util.js')

Page({
  data: {
    activities: [],
    API_BASE: 'http://10.13.5.22:8080'
  },
  
  onLoad() {
    this.loadActivities()
  },
  
  onShow() {
    this.loadActivities()
  },
  
  // 处理图片URL，将相对路径转为完整URL
  fixAvatarUrl(avatar) {
    if (avatar && !avatar.startsWith('http')) {
      return this.data.API_BASE + avatar
    }
    return avatar
  },
  
  loadActivities() {
    api.getActivityList().then(data => {
      // 使用Map去重，按id唯一
      const uniqueMap = new Map()
      ;(data || []).forEach(item => {
        if (!uniqueMap.has(item.id)) {
          // 优先使用社团头像，否则用活动封面，最后用默认图片
          const cover = item.clubAvatar 
            ? this.fixAvatarUrl(item.clubAvatar)
            : (item.cover 
              ? this.fixAvatarUrl(item.cover) 
              : '/images/default-club.png')
          uniqueMap.set(item.id, {
            ...item,
            cover: cover,
            startTime: util.formatTime(item.startTime),
            endTime: util.formatTime(item.endTime)
          })
        }
      })
      const activities = Array.from(uniqueMap.values())
      this.setData({ activities })
    })
  },
  
  onDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: '/pages/activity/detail?id=' + id
    })
  },
  
  onPullDownRefresh() {
    this.loadActivities().then(() => {
      wx.stopPullDownRefresh()
    })
  }
})