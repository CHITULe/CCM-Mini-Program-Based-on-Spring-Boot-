const api = require('../../utils/api.js')
const util = require('../../utils/util.js')

Page({
  data: {
    tab: 'info',
    clubId: null,
    club: {},
    members: [],
    notices: [],
    activities: [],
    activitySelectedIds: [],
    isActivityEditMode: false,
    categories: ['学术科技', '文艺体育', '公益服务', '兴趣爱好', '其他'],
    categoryIndex: 0,
    pendingApplies: []  // 待处理的申请
  },

  onLoad(options) {
    const clubId = options.id || options.clubId
    if (clubId) {
      this.setData({ clubId: parseInt(clubId) })
      this.loadClubDetail()
    } else {
      wx.showToast({ title: '缺少社团ID', icon: 'none' })
    }
  },

  loadClubDetail() {
    api.getClubDetail(this.data.clubId).then(club => {
      const categoryIndex = this.data.categories.indexOf(club.category) || 0
      this.setData({ club, categoryIndex })
    }).catch(err => {
      wx.showToast({ title: '加载失败', icon: 'none' })
    })
    this.loadMembers()
    this.loadPendingApplies()  // 加载待处理的申请
    this.loadNotices()
    this.loadActivities()
  },

  loadMembers() {
    api.request('/club/members?clubId=' + this.data.clubId).then(data => {
      this.setData({ members: data })
    }).catch(err => {
      console.error('加载成员失败', err)
    })
  },

  loadNotices() {
    api.getClubNotices(this.data.clubId).then(data => {
      const notices = (data || []).map(item => ({
        ...item,
        createTime: util.formatTime(item.createTime)
      }))
      this.setData({ notices })
    }).catch(err => {
      console.error('加载公告失败', err)
    })
  },

  loadActivities() {
    api.getClubActivities(this.data.clubId).then(data => {
      const activities = (data || []).map(item => ({
        ...item,
        selected: false
      }))
      this.setData({ 
        activities, 
        activitySelectedIds: [],
        isActivityEditMode: false  // 退出编辑模式
      })
    }).catch(err => {
      console.error('加载活动失败', err)
    })
  },

  // 加载待处理的入团申请
  loadPendingApplies() {
    api.request('/apply/list?clubId=' + this.data.clubId + '&status=PENDING').then(data => {
      this.setData({ pendingApplies: data || [] })
    }).catch(err => {
      console.error('加载申请列表失败', err)
    })
  },

  // 审批申请
  reviewApply(e) {
    const { id, action } = e.currentTarget.dataset
    const status = action === 'approve' ? 'APPROVED' : 'REJECTED'
    const content = status === 'APPROVED' ? '确定通过该申请？' : '确定拒绝该申请？'
    
    wx.showModal({
      title: '提示',
      content: content,
      success: (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '处理中...' })
          api.request('/apply/review', 'POST', { id, status }).then(() => {
            wx.hideLoading()
            wx.showToast({ title: status === 'APPROVED' ? '已通过' : '已拒绝', icon: 'success' })
            this.loadPendingApplies()  // 刷新申请列表
            this.loadMembers()  // 刷新成员列表（如果通过了，需要把新成员加入）
          }).catch(err => {
            wx.hideLoading()
            wx.showToast({ title: '操作失败', icon: 'none' })
          })
        }
      }
    })
  },

  // 删除申请
  deleteApplyItem(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '确认删除',
      content: '确定要删除该申请记录吗？',
      success: (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '删除中...' })
          api.deleteApply(id).then(() => {
            wx.hideLoading()
            wx.showToast({ title: '已删除', icon: 'success' })
            this.loadPendingApplies()
          }).catch(err => {
            wx.hideLoading()
            wx.showToast({ title: '删除失败', icon: 'none' })
          })
        }
      }
    })
  },

  // 活动编辑模式
  toggleActivityEditMode() {
    this.setData({
      isActivityEditMode: !this.data.isActivityEditMode,
      activitySelectedIds: [],
      activities: this.data.activities.map(item => ({ ...item, selected: false }))
    })
  },

  // 选择/取消选择活动
  onActivitySelect(e) {
    const id = e.currentTarget.dataset.id
    const activities = this.data.activities.map(item => {
      if (item.id === id) {
        return { ...item, selected: !item.selected }
      }
      return item
    })
    const activitySelectedIds = activities.filter(item => item.selected).map(item => item.id)
    this.setData({ activities, activitySelectedIds })
  },

  // 全选活动
  onActivitySelectAll() {
    const allSelected = this.data.activitySelectedIds.length === this.data.activities.length
    const activities = this.data.activities.map(item => ({
      ...item,
      selected: !allSelected
    }))
    const activitySelectedIds = allSelected ? [] : activities.filter(item => item.selected).map(item => item.id)
    this.setData({ activities, activitySelectedIds })
  },

  // 删除选中的活动
  onActivityDeleteSelected() {
    if (this.data.activitySelectedIds.length === 0) {
      wx.showToast({ title: '请先选择活动', icon: 'none' })
      return
    }
    wx.showModal({
      title: '确认删除',
      content: '确定要删除选中的 ' + this.data.activitySelectedIds.length + ' 个活动吗？',
      success: (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '删除中...' })
          Promise.all(this.data.activitySelectedIds.map(id => api.deleteActivity(id)))
            .then(() => {
              wx.hideLoading()
              wx.showToast({ title: '已删除', icon: 'success' })
              this.setData({ isActivityEditMode: false })
              this.loadActivities()
            })
            .catch(err => {
              wx.hideLoading()
              wx.showToast({ title: '删除失败', icon: 'none' })
            })
        }
      }
    })
  },

  // 删除单个活动
  onActivityDeleteOne(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '确认删除',
      content: '确定要删除该活动吗？',
      success: (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '删除中...' })
          api.deleteActivity(id)
            .then(() => {
              wx.hideLoading()
              wx.showToast({ title: '已删除', icon: 'success' })
              this.loadActivities()
            })
            .catch(err => {
              wx.hideLoading()
              wx.showToast({ title: '删除失败', icon: 'none' })
            })
        }
      }
    })
  },

  switchTab(e) {
    const tab = e.currentTarget.dataset.tab
    this.setData({ tab: tab })
    // 切换到申请管理时重新加载
    if (tab === 'applies') {
      this.loadPendingApplies()
    }
  },

  // 社团信息
  onNameInput(e) {
    this.setData({ 'club.name': e.detail.value })
  },
  onDescInput(e) {
    this.setData({ 'club.description': e.detail.value })
  },
  onCategoryChange(e) {
    this.setData({ 
      categoryIndex: e.detail.value,
      'club.category': this.data.categories[e.detail.value]
    })
  },
  onMaxInput(e) {
    this.setData({ 'club.maxMembers': e.detail.value })
  },
  saveClub() {
    wx.showLoading({ title: '保存中...' })
    api.updateClub(this.data.club).then(() => {
      wx.hideLoading()
      wx.showToast({ title: '保存成功', icon: 'success' })
    }).catch(err => {
      wx.hideLoading()
      wx.showToast({ title: '保存失败', icon: 'none' })
    })
  },

  // 成员管理
  removeMember(e) {
    const userId = e.currentTarget.dataset.id
    const userName = e.currentTarget.dataset.name || '该成员'
    wx.showModal({
      title: '移除成员',
      content: '确定要将「' + userName + '」移出社团吗？该成员会收到系统通知。',
      confirmText: '确认移除',
      confirmColor: '#ff4d4f',
      success: (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '处理中...' })
          api.removeMember(this.data.clubId, userId).then(() => {
            wx.hideLoading()
            wx.showToast({ title: '已移除', icon: 'success' })
            this.loadMembers()
          }).catch(err => {
            wx.hideLoading()
            wx.showToast({ title: '移除失败', icon: 'none' })
          })
        }
      }
    })
  },
  // 公告管理
  showAddNotice() {
    wx.showModal({
      title: '发布公告',
      editable: true,
      placeholderText: '请输入公告标题',
      success: (res) => {
        if (res.confirm && res.content) {
          this.setData({ noticeTitle: res.content })
          this.showNoticeContent()
        }
      }
    })
  },
  showNoticeContent() {
    wx.showModal({
      title: '公告内容',
      editable: true,
      placeholderText: '请输入公告内容',
      success: (res) => {
        if (res.confirm && res.content) {
          this.createNotice(this.data.noticeTitle, res.content)
        }
      }
    })
  },
  createNotice(title, content) {
    api.createNotice({
      title,
      content,
      clubId: this.data.clubId
    }).then(() => {
      wx.showToast({ title: '发布成功', icon: 'success' })
      this.loadNotices()
    }).catch(err => {
      wx.showToast({ title: '发布失败', icon: 'none' })
    })
  },
  editNotice(e) {
    const { id, title, content } = e.currentTarget.dataset
    wx.showModal({
      title: '编辑公告',
      editable: true,
      placeholderText: '请输入新内容',
      content: content,
      success: (res) => {
        if (res.confirm && res.content !== content) {
          api.updateNotice({ id, title, content: res.content }).then(() => {
            wx.showToast({ title: '更新成功', icon: 'success' })
            this.loadNotices()
          }).catch(err => {
            wx.showToast({ title: '更新失败', icon: 'none' })
          })
        }
      }
    })
  },
  deleteNotice(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '提示',
      content: '确定删除该公告吗？',
      success: (res) => {
        if (res.confirm) {
          api.deleteNotice(id).then(() => {
            wx.showToast({ title: '已删除', icon: 'success' })
            this.loadNotices()
          }).catch(err => {
            wx.showToast({ title: '删除失败', icon: 'none' })
          })
        }
      }
    })
  },

  // 活动管理
  createActivity() {
    wx.navigateTo({ url: '/pages/activity/create?clubId=' + this.data.clubId })
  },
  publishActivity(e) {
    const id = e.currentTarget.dataset.id
    api.publishActivity(id).then(() => {
      wx.showToast({ title: '已发布', icon: 'success' })
      this.loadActivities()
    }).catch(err => {
      wx.showToast({ title: '发布失败', icon: 'none' })
    })
  },
  viewActivity(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: '/pages/activity/detail?id=' + id })
  }
})
