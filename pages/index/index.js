const api = require('../../utils/api.js')
const util = require('../../utils/util.js')
const app = getApp()

Page({
  data: {
    notices: [],
    clubs: [],
    activities: [],
    searchKeyword: '',
    API_BASE: 'http://10.13.5.22:8080'
  },
  
  onLoad() {
    // 检查是否已登录（JWT模式：通过token判断）
    const token = wx.getStorageSync('token')
    if (!token) {
      wx.redirectTo({ url: '/pages/login/login' })
      return
    }
    
    // 尝试从storage恢复用户信息
    const userInfo = wx.getStorageSync('userInfo')
    if (userInfo) {
      getApp().globalData.userInfo = userInfo
    }
    
    this.loadData()
  },
  
  onShow() {
    this.loadData()
  },
  
  // 处理图片URL，将相对路径转为完整URL
  fixAvatarUrl(avatar) {
    if (avatar && !avatar.startsWith('http')) {
      return this.data.API_BASE + avatar
    }
    return avatar
  },
  
  loadData() {
    // 加载公告
    api.getNoticeList().then(data => {
      const notices = (data || []).map(item => ({
        ...item,
        createTime: util.formatTime(item.createTime)
      }))
      this.setData({ notices })
    })
    
    // 加载社团
    api.getClubList().then(data => {
      // 处理图片URL，将相对路径转为完整URL
      const API_BASE = 'http://10.13.5.22:8080'
      const clubs = (data || []).slice(0, 3).map(item => ({
        ...item,
        avatar: item.avatar && !item.avatar.startsWith('http') 
          ? API_BASE + item.avatar 
          : item.avatar
      }))
      this.setData({ clubs })
    })
    
    // 加载活动
    api.getActivityList().then(data => {
      // 使用Map去重
      const uniqueMap = new Map()
      ;(data || []).forEach(item => {
        if (!uniqueMap.has(item.id)) {
          // 优先使用社团头像，否则用活动封面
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
      const activities = Array.from(uniqueMap.values()).slice(0, 5)
      this.setData({ activities })
    })
  },
  
  onSearchInput(e) {
    this.setData({ searchKeyword: e.detail.value })
  },
  
  onSearch() {
    const keyword = this.data.searchKeyword
    if (keyword) {
      // 搜索结果跳转到社团列表（tabBar页面）
      wx.switchTab({
        url: '/pages/club/club?keyword=' + keyword
      })
    }
  },
  
  onNoticeDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: '/pages/notice/detail?id=' + id
    })
  },
  
  onNavigate(e) {
    const url = e.currentTarget.dataset.url
    // tabBar页面需要用switchTab
    if (url.includes('/pages/club/') || url.includes('/pages/activity/') || url.includes('/pages/profile/')) {
      wx.switchTab({ url })
    } else {
      wx.navigateTo({ url })
    }
  },
  
  onScanCode() {
    wx.scanCode({
      success: (res) => {
        const signCode = res.result
        api.getActivityBySignCode(signCode).then(activity => {
          wx.navigateTo({
            url: '/pages/activity/detail?id=' + activity.id
          })
        }).catch(() => {
          wx.showToast({ title: '活动不存在', icon: 'none' })
        })
      }
    })
  },
  
  onClubDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: '/pages/club/detail?id=' + id
    })
  },
  
  onActivityDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: '/pages/activity/detail?id=' + id
    })
  }
})