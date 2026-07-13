const api = require('../../utils/api.js')
const util = require('../../utils/util.js')
const avatar = require('../../utils/avatar.js')
const app = getApp()

Page({
  data: {
    club: {},
    members: [],
    activities: [],
    isMember: false,
    isLeader: false,
    API_BASE: 'http://10.13.5.22:8080'
  },
  
  onLoad(options) {
    this.clubId = options.id
    this.loadClubDetail()
  },
  
  onShow() {
    // 每次显示页面时刷新成员状态
    if (this.clubId) {
      this.checkMemberStatus()
    }
  },
  
  // 处理图片URL，将相对路径转为完整URL
  fixAvatarUrl(avatar) {
    if (avatar && !avatar.startsWith('http')) {
      return this.data.API_BASE + avatar
    }
    return avatar
  },
  
  // 为成员生成专属头像
  processMembers(members) {
    return (members || []).map(member => {
      const nickname = member.nickname || '?'
      const avatarInfo = avatar.getAvatarWithEmoji(nickname)
      return {
        ...member,
        avatarEmoji: avatarInfo.emoji,
        avatarBgColor: avatarInfo.backgroundColor,
        avatarUrl: member.avatar ? this.fixAvatarUrl(member.avatar) : avatar.generateAvatarUrl(nickname)
      }
    })
  },
  
  loadClubDetail() {
    api.getClubDetail(this.clubId).then(club => {
      const user = app.globalData.userInfo
      const isLeader = user && (user.id === club.leaderId || user.role === 'LEADER')
      this.setData({ 
        club: {
          ...club,
          avatar: this.fixAvatarUrl(club.avatar)
        },
        isLeader
      })
    })
    
    this.checkMemberStatus()
    
    // 加载成员
    api.request('/club/members?clubId=' + this.clubId).then(data => {
      this.setData({ members: this.processMembers(data) })
    })
    
    // 加载活动
    api.getClubActivities(this.clubId).then(data => {
      // 使用Map去重
      const uniqueMap = new Map()
      ;(data || []).forEach(item => {
        if (!uniqueMap.has(item.id)) {
          uniqueMap.set(item.id, {
            ...item,
            startTime: util.formatTime(item.startTime)
          })
        }
      })
      const activities = Array.from(uniqueMap.values())
      this.setData({ activities })
    })
  },
  
  checkMemberStatus() {
    // 检查是否是社长或成员
    api.request('/club/isMember?clubId=' + this.clubId).then(data => {
      const user = app.globalData.userInfo
      const isLeader = user && (user.role === 'LEADER' || user.role === 'ADMIN')
      this.setData({ 
        isMember: data || isLeader,
        isLeader: isLeader
      })
    })
  },
  
  onApply() {
    wx.navigateTo({
      url: '/pages/apply/apply?clubId=' + this.clubId
    })
  },
  
  onPublishActivity() {
    wx.navigateTo({
      url: '/pages/activity/create?clubId=' + this.clubId
    })
  },
  
  onActivityDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: '/pages/activity/detail?id=' + id
    })
  }
})