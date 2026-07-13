const api = require('../../utils/api.js')

Page({
  data: {
    clubs: []
  },
  
  onShow() {
    this.loadClubs()
  },
  
  loadClubs() {
    api.getClubList().then(data => {
      this.setData({ clubs: data })
    }).catch(err => {
      console.error('加载失败:', err)
      wx.showToast({ title: '加载失败', icon: 'none', duration: 3000 })
    })
  },
  
  onAdd() {
    wx.navigateTo({ url: '/pages/club/create' })
  },
  
  onSetLeader(e) {
    const clubId = e.currentTarget.dataset.id
    const clubName = e.currentTarget.dataset.name
    wx.showModal({
      title: '任命社长 - ' + clubName,
      editable: true,
      placeholderText: '请输入用户ID',
      success: (res) => {
        if (res.confirm && res.content) {
          const leaderId = parseInt(res.content)
          if (!leaderId) {
            wx.showToast({ title: '请输入正确的用户ID', icon: 'none' })
            return
          }
          api.setClubLeader(clubId, leaderId).then(() => {
            wx.showToast({ title: '任命成功', icon: 'success' })
            this.loadClubs()
          }).catch(err => {
            wx.showToast({ title: '任命失败', icon: 'none' })
          })
        }
      }
    })
  },
  
  // 禁用社团（逻辑删除）
  onDisable(e) {
    const id = e.currentTarget.dataset.id
    const clubName = e.currentTarget.dataset.name
    wx.showModal({
      title: '禁用社团',
      content: '确定禁用「' + clubName + '」吗？禁用后用户将无法申请加入。',
      confirmText: '确认禁用',
      confirmColor: '#ff9800',
      success: (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '处理中...' })
          api.request('/club/delete?id=' + id, 'DELETE').then(() => {
            wx.hideLoading()
            wx.showToast({ title: '已禁用', icon: 'success' })
            this.loadClubs()
          }).catch(err => {
            wx.hideLoading()
            wx.showToast({ title: '操作失败', icon: 'none' })
          })
        }
      }
    })
  },
  
  // 解散社团（彻底删除，发送通知）
  onDissolve(e) {
    const id = e.currentTarget.dataset.id
    const clubName = e.currentTarget.dataset.name
    wx.showModal({
      title: '解散社团',
      content: '⚠️ 重要警告\n\n确定要彻底解散「' + clubName + '」吗？\n\n此操作将：\n• 删除该社团及所有成员\n• 清除该社团所有活动\n• 清除该社团所有公告\n• 系统将通知所有成员\n\n此操作不可恢复！',
      confirmText: '确认解散',
      confirmColor: '#ff4d4f',
      success: (res) => {
        if (res.confirm) {
          wx.showModal({
            title: '再次确认',
            content: '您确定要执行解散操作吗？所有数据将被永久删除！',
            confirmText: '确定解散',
            confirmColor: '#ff4d4f',
            success: (res2) => {
              if (res2.confirm) {
                wx.showLoading({ title: '正在解散...' })
                api.dissolveClub(id).then(() => {
                  wx.hideLoading()
                  wx.showToast({ title: '社团已解散', icon: 'success' })
                  this.loadClubs()
                }).catch(err => {
                  wx.hideLoading()
                  wx.showToast({ title: '操作失败', icon: 'none' })
                })
              }
            }
          })
        }
      }
    })
  }
})
