const api = require('../../utils/api.js')

Page({
  data: {
    tab: 'joined',
    joinedClubs: [],
    pendingClubs: [],
    clubs: [],
    API_BASE: 'http://10.13.5.22:8080'
  },

  onLoad() {
    this.loadMyClubs()
  },

  onShow() {
    this.loadMyClubs()
  },

  // 处理图片URL，将相对路径转为完整URL
  fixAvatarUrl(avatar) {
    if (avatar && !avatar.startsWith('http')) {
      return this.data.API_BASE + avatar
    }
    return avatar
  },

  loadMyClubs() {
    wx.showLoading({ title: '加载中...' })
    
    Promise.all([
      api.getMyClubs(),
      api.getMyApplies()
    ]).then(([members, applies]) => {
      wx.hideLoading()
      
      // 处理已加入的社团 - 直接使用后端返回的字段
      const joined = (members || []).map(item => ({
        id: item.clubId,
        name: item.name,
        avatar: this.fixAvatarUrl(item.avatar),
        category: item.category || '',
        role: item.role
      }))
      
      // 处理申请中的社团
      const pending = (applies || []).filter(item => item.status === 'PENDING').map(item => ({
        id: item.clubId,
        name: item.clubName,
        avatar: '',
        category: '',
        role: 'PENDING'
      }))
      
      this.setData({
        joinedClubs: joined,
        pendingClubs: pending
      })
      this.filterClubs()
    }).catch(err => {
      wx.hideLoading()
      console.error('加载失败', err)
      wx.showToast({ title: '加载失败', icon: 'none' })
    })
  },

  switchTab(e) {
    this.setData({ tab: e.currentTarget.dataset.tab })
    this.filterClubs()
  },

  filterClubs() {
    if (this.data.tab === 'joined') {
      this.setData({ clubs: this.data.joinedClubs })
    } else {
      this.setData({ clubs: this.data.pendingClubs })
    }
  },

  onClubDetail(e) {
    const id = e.currentTarget.dataset.id
    const club = e.currentTarget.dataset.club
    // 社长进入管理页，普通成员进入详情页
    if (club && club.role === 'LEADER') {
      wx.navigateTo({ url: '/pages/club/manage?id=' + id })
    } else {
      wx.navigateTo({ url: '/pages/club/detail?id=' + id })
    }
  },

  goExplore() {
    wx.switchTab({ url: '/pages/index/index' })
  }
})
