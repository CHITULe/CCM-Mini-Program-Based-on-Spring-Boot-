const api = require('../../utils/api.js')

Page({
  data: {
    clubs: [],
    keyword: '',
    page: 1,
    API_BASE: 'http://10.13.5.22:8080'
  },
  
  onLoad(options) {
    if (options.keyword) {
      this.setData({ keyword: options.keyword })
      this.onSearch()
    } else {
      this.loadClubs()
    }
  },
  
  onShow() {
    // 只有在有数据时才刷新，避免重复加载
    if (this.data.clubs.length > 0) {
      this.loadClubs()
    }
  },
  
  // 处理图片URL，将相对路径转为完整URL
  fixAvatarUrl(avatar) {
    if (avatar && !avatar.startsWith('http')) {
      return this.data.API_BASE + avatar
    }
    return avatar
  },
  
  loadClubs() {
    api.getClubList().then(data => {
      const clubs = (data || []).map(item => ({
        ...item,
        avatar: this.fixAvatarUrl(item.avatar)
      }))
      this.setData({ clubs })
    })
  },
  
  onInput(e) {
    this.setData({ keyword: e.detail.value })
  },
  
  onSearch() {
    const keyword = this.data.keyword
    if (keyword) {
      api.searchClub(keyword).then(data => {
        const clubs = (data || []).map(item => ({
          ...item,
          avatar: this.fixAvatarUrl(item.avatar)
        }))
        this.setData({ clubs })
      })
    } else {
      this.loadClubs()
    }
  },
  
  onDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: '/pages/club/detail?id=' + id
    })
  },
  
  onApply(e) {
    const clubId = e.currentTarget.dataset.id
    wx.navigateTo({
      url: '/pages/apply/apply?clubId=' + clubId
    })
  },
  
  onPullDownRefresh() {
    this.loadClubs().then(() => {
      wx.stopPullDownRefresh()
    })
  }
})