const api = require('../../utils/api.js')
const app = getApp()

Page({
  data: {
    title: '',
    description: '',
    location: '',
    startDate: '',
    startTime: '',
    endDate: '',
    endTime: '',
    deadlineDate: '',
    deadlineTime: '',
    clubs: [],
    selectedClubId: '',
    selectedClubName: '',
    maxParticipants: '',
    isAdmin: false
  },

  onLoad() {
    const user = app.globalData.userInfo
    this.setData({ isAdmin: user && user.role === 'ADMIN' })
    this.loadMyClubs()
  },

  loadMyClubs() {
    // 社长获取自己管理的社团，管理员获取所有社团
    if (this.data.isAdmin) {
      api.getClubList().then(data => {
        this.setData({ clubs: data || [] })
      })
    } else {
      // 社长获取自己管理的社团
      api.getMyClubs().then(data => {
        const clubs = data || []
        this.setData({ clubs: clubs })
        // 如果有社团，默认选中第一个
        if (clubs.length > 0) {
          const firstClub = clubs[0]
          this.setData({
            selectedClubId: firstClub.clubId || firstClub.id,
            selectedClubName: firstClub.name
          })
        }
      })
    }
  },

  onTitleInput(e) {
    this.setData({ title: e.detail.value })
  },

  onDescInput(e) {
    this.setData({ description: e.detail.value })
  },

  onLocationInput(e) {
    this.setData({ location: e.detail.value })
  },

  onStartDateChange(e) {
    this.setData({ startDate: e.detail.value })
  },

  onStartTimeChange(e) {
    this.setData({ startTime: e.detail.value })
  },

  onEndDateChange(e) {
    this.setData({ endDate: e.detail.value })
  },

  onEndTimeChange(e) {
    this.setData({ endTime: e.detail.value })
  },

  onDeadlineDateChange(e) {
    this.setData({ deadlineDate: e.detail.value })
  },

  onDeadlineTimeChange(e) {
    this.setData({ deadlineTime: e.detail.value })
  },

  onClubChange(e) {
    const index = e.detail.value
    const club = this.data.clubs[index]
    this.setData({
      selectedClubId: club.clubId || club.id,
      selectedClubName: club.name
    })
  },

  onMaxInput(e) {
    this.setData({ maxParticipants: e.detail.value })
  },

  onSubmit() {
    const { title, description, location, maxParticipants, selectedClubId } = this.data
    if (!title) {
      wx.showToast({ title: '请输入活动标题', icon: 'none' })
      return
    }
    if (!description) {
      wx.showToast({ title: '请输入活动描述', icon: 'none' })
      return
    }
    if (!location) {
      wx.showToast({ title: '请输入活动地点', icon: 'none' })
      return
    }
    if (!this.data.startDate || !this.data.startTime) {
      wx.showToast({ title: '请选择开始时间', icon: 'none' })
      return
    }
    if (!this.data.endDate || !this.data.endTime) {
      wx.showToast({ title: '请选择结束时间', icon: 'none' })
      return
    }
    if (!selectedClubId) {
      wx.showToast({ title: '请选择社团', icon: 'none' })
      return
    }

    const startTime = this.data.startDate + ' ' + this.data.startTime
    const endTime = this.data.endDate + ' ' + this.data.endTime

    api.createActivity({
      title,
      description,
      location,
      startTime,
      endTime,
      clubId: selectedClubId,
      maxParticipants: parseInt(maxParticipants) || 0
    }).then(() => {
      wx.showToast({ title: '发布成功', icon: 'success' })
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
    }).catch(err => {
      wx.showToast({ title: '发布失败', icon: 'none' })
    })
  }
})
