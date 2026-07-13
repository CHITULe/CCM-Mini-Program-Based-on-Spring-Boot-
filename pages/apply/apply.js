const api = require('../../utils/api.js')

Page({
  data: {
    clubId: null,
    club: {},
    reason: '',
    API_BASE: 'http://10.13.5.22:8080'
  },

  onLoad(options) {
    if (options.clubId) {
      this.setData({ clubId: parseInt(options.clubId) })
      this.loadClubInfo()
    } else {
      wx.showToast({ title: '缺少社团ID', icon: 'none' })
      wx.navigateBack()
    }
  },

  // 处理图片URL，将相对路径转为完整URL
  fixAvatarUrl(avatar) {
    if (avatar && !avatar.startsWith('http')) {
      return this.data.API_BASE + avatar
    }
    return avatar
  },

  loadClubInfo() {
    api.getClubDetail(this.data.clubId).then(club => {
      this.setData({ 
        club: {
          ...club,
          avatar: this.fixAvatarUrl(club.avatar)
        }
      })
    }).catch(err => {
      wx.showToast({ title: '加载失败', icon: 'none' })
    })
  },

  onReasonInput(e) {
    this.setData({ reason: e.detail.value })
  },

  onSubmit() {
    const reason = this.data.reason || '我想加入社团'
    wx.showLoading({ title: '提交中...' })
    
    api.submitApply(this.data.clubId, reason).then(() => {
      wx.hideLoading()
      wx.showToast({ title: '申请已提交', icon: 'success' })
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
    }).catch(err => {
      wx.hideLoading()
      wx.showToast({ title: '提交失败', icon: 'none' })
    })
  }
})
