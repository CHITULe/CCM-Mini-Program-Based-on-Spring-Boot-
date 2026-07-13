const api = require('../../utils/api.js')
const util = require('../../utils/util.js')

Page({
  data: {
    activity: {},
    isFavorited: false,
    hasSigned: false,
    signRecords: [],
    signCount: 0,
    canShowQRCode: false,  // 是否有权限查看二维码（社长或创建者）
    qrcodeUpdated: false,   // 是否收到实时更新
    qrcodeUrl: '',         // 二维码图片URL
    isRegistered: false,    // 是否已报名
    registrationCount: 0,   // 报名人数
    API_BASE: 'http://10.62.62.192:8080'
  },
  
  onLoad(options) {
    this.activityId = options.id
    this.autoSign = options.autoSign === 'true'
    this.loadActivityDetail()
    
    // 连接 WebSocket 监听二维码实时更新
    this.initWebSocket()
    
    // 启动 15 秒自动刷新定时器
    this.startAutoRefresh()
  },
  
  // 15秒自动刷新二维码
  startAutoRefresh() {
    // 清除之前的定时器
    if (this.autoRefreshTimer) {
      clearInterval(this.autoRefreshTimer)
    }
    
    // 每15秒刷新一次二维码
    this.autoRefreshTimer = setInterval(() => {
      if (this.data.canShowQRCode) {
        console.log('自动刷新二维码...')
        api.refreshSignCode(this.activityId).then(newSignCode => {
          const activity = this.data.activity
          activity.signCode = newSignCode
          this.setData({ activity })
          this.drawQRCode(newSignCode)
        }).catch(err => {
          console.error('自动刷新失败', err)
        })
      }
    }, 15000) // 15秒
  },
  
  // 初始化 WebSocket 连接
  initWebSocket() {
    console.log('initWebSocket 被调用, activityId:', this.activityId)
    
    api.connectWebSocket().then(() => {
      console.log('WebSocket 连接成功，开始监听二维码更新')
      
      // 订阅该活动的二维码更新
      console.log('准备订阅活动:', this.activityId)
      this.unsubscribe = api.subscribeQRCodeUpdate(this.activityId, (message) => {
        console.log('收到二维码更新:', message)
        
        const activity = this.data.activity
        activity.signCode = message.signCode
        this.setData({ 
          activity,
          qrcodeUpdated: true
        })
        
        // 重新绘制二维码
        this.drawQRCode(message.signCode)
        
        // 显示提示
        wx.showToast({
          title: '二维码已更新',
          icon: 'success',
          duration: 2000
        })
        
        // 3秒后隐藏更新提示
        setTimeout(() => {
          this.setData({ qrcodeUpdated: false })
        }, 3000)
      })
    }).catch(err => {
      console.error('WebSocket 连接失败:', err)
    })
  },
  
  onUnload() {
    // 页面卸载时清理
    if (this.unsubscribe) {
      this.unsubscribe()
    }
    if (this.autoRefreshTimer) {
      clearInterval(this.autoRefreshTimer)
    }
    api.closeWebSocket()
  },
  
  onShow() {
    // 每次进入页面刷新签到数据
    this.loadSignRecords()
  },
  
  // 处理图片URL，将相对路径转为完整URL
  fixAvatarUrl(avatar) {
    if (avatar && !avatar.startsWith('http')) {
      return this.data.API_BASE + avatar
    }
    return avatar
  },
  
  onPullDownRefresh() {
    // 下拉刷新
    Promise.all([
      api.getActivityDetail(this.activityId),
      api.checkSign(this.activityId),
      api.getSignRecords(this.activityId),
      api.checkRegistration(this.activityId),
      api.getRegistrationCount(this.activityId)
    ]).then(([activity, hasSigned, records, isRegistered, regCount]) => {
      activity.startTime = util.formatTime(activity.startTime)
      activity.endTime = util.formatTime(activity.endTime)
      // 优先使用社团头像
      if (activity.clubAvatar) {
        activity.cover = this.fixAvatarUrl(activity.clubAvatar)
      } else if (activity.cover) {
        activity.cover = this.fixAvatarUrl(activity.cover)
      }
      const signRecords = (records || []).map(item => ({
        ...item,
        signTime: util.formatTime(item.signTime)
      }))
      this.setData({ 
        activity, 
        canShowQRCode: activity.canShowQRCode,
        hasSigned,
        signRecords,
        signCount: signRecords.length,
        isRegistered,
        registrationCount: Array.isArray(regCount) ? regCount.length : regCount
      })
      wx.stopPullDownRefresh()
      
      // 如果有权限，生成二维码
      if (activity.canShowQRCode) {
        this.drawQRCode(activity.signCode)
      }
      
      // 如果是扫码跳转来的，自动触发签到
      if (this.autoSign && !hasSigned) {
        this.onSign()
        this.autoSign = false
      }
    }).catch(() => {
      wx.stopPullDownRefresh()
    })
  },
  
  loadActivityDetail() {
    api.getActivityDetail(this.activityId).then(activity => {
      activity.startTime = util.formatTime(activity.startTime)
      activity.endTime = util.formatTime(activity.endTime)
      // 优先使用社团头像
      if (activity.clubAvatar) {
        activity.cover = this.fixAvatarUrl(activity.clubAvatar)
      } else if (activity.cover) {
        activity.cover = this.fixAvatarUrl(activity.cover)
      }
      this.setData({ 
        activity,
        canShowQRCode: activity.canShowQRCode || false
      })
      
      // 如果有权限，生成二维码
      if (activity.canShowQRCode) {
        this.drawQRCode(activity.signCode)
      }
      
      // 检查是否已收藏
      return api.checkFavorite(this.activityId)
    }).then(isFavorited => {
      this.setData({ isFavorited })
      // 检查是否已报名
      return api.checkRegistration(this.activityId)
    }).then(isRegistered => {
      this.setData({ isRegistered })
      // 获取报名人数
      return api.getRegistrationCount(this.activityId)
    }).then(regCount => {
      this.setData({ registrationCount: Array.isArray(regCount) ? regCount.length : regCount })
    }).catch(err => {
      console.error('加载失败', err)
    })
    
    // 加载签到记录
    this.loadSignRecords()
  },
  
  // 加载签到记录
  loadSignRecords() {
    api.getSignRecords(this.activityId).then(records => {
      const signRecords = (records || []).map(item => ({
        ...item,
        signTime: util.formatTime(item.signTime)
      }))
      this.setData({ 
        signRecords,
        signCount: signRecords.length 
      })
    })
  },
  
  // 生成二维码图片URL（使用后端生成）
  drawQRCode(signCode) {
    const qrcodeUrl = `${this.data.API_BASE}/api/qrcode/generate?content=${encodeURIComponent(signCode)}&size=300`
    this.setData({ qrcodeUrl })
  },
  
  onSign() {
    if (this.data.hasSigned) {
      wx.showToast({ title: '已签到', icon: 'none' })
      return
    }
    
    // 如果是从扫码页跳转来的，直接签到
    if (this.autoSign) {
      this.performSign()
      return
    }
    
    // 否则需要扫描验证
    wx.scanCode({
      onlyFromCamera: true,
      success: (res) => {
        console.log('扫码结果:', res)
        // 扫码内容可能是纯文本，也可能是URL
        let signCode = res.result || res.code
        // 如果是URL，提取最后的签到码
        if (signCode.includes('/')) {
          signCode = signCode.split('/').pop()
        }
        console.log('提取的签到码:', signCode)
        
        // 调用后端验证签到码
        api.getActivityBySignCode(signCode).then(activity => {
          console.log('验证通过，活动:', activity)
          if (activity.id == this.activityId) {
            // 验证通过后，先检查是否已报名
            return api.checkRegistration(this.activityId).then(isRegistered => {
              if (!isRegistered) {
                wx.showModal({
                  title: '提示',
                  content: '签到需要先报名该活动，是否现在去报名？',
                  confirmText: '去报名',
                  cancelText: '取消',
                  success: (res) => {
                    if (res.confirm) {
                      this.onRegister()
                    }
                  }
                })
                return Promise.reject('未报名')
              }
              this.performSign()
            })
          } else {
            wx.showToast({ title: '请扫描当前活动的二维码', icon: 'none' })
          }
        }).catch((err) => {
          if (err !== '未报名') {
            wx.showToast({ title: '签到码已过期或无效', icon: 'none' })
          }
        })
      },
      fail: () => {
        wx.showToast({ title: '扫码取消', icon: 'none' })
      }
    })
  },
  
  // 执行签到
  performSign() {
    api.signIn(this.activityId).then(() => {
      wx.showToast({ title: '签到成功', icon: 'success' })
      this.setData({ hasSigned: true })
      // 刷新签到记录
      this.loadSignRecords()
    }).catch((err) => {
      // 显示后端返回的错误消息
      const msg = err && err.message ? err.message : '签到失败'
      wx.showToast({ title: msg, icon: 'none', duration: 3000 })
    })
  },
  
  onFavorite() {
    if (this.data.isFavorited) {
      api.removeFavorite(this.activityId).then(() => {
        wx.showToast({ title: '取消收藏', icon: 'success' })
        this.setData({ isFavorited: false })
      })
    } else {
      api.addFavorite(this.activityId).then(() => {
        wx.showToast({ title: '收藏成功', icon: 'success' })
        this.setData({ isFavorited: true })
      })
    }
  },

  // 报名/取消报名
  onRegister() {
    if (this.data.isRegistered) {
      // 取消报名
      wx.showModal({
        title: '确认取消',
        content: '确定要取消报名该活动吗？',
        success: (res) => {
          if (res.confirm) {
            wx.showLoading({ title: '处理中...' })
            api.cancelRegistration(this.activityId).then(() => {
              wx.hideLoading()
              wx.showToast({ title: '已取消报名', icon: 'success' })
              this.setData({ isRegistered: false, registrationCount: Math.max(0, this.data.registrationCount - 1) })
            }).catch(() => {
              wx.hideLoading()
              wx.showToast({ title: '取消失败', icon: 'none' })
            })
          }
        }
      })
    } else {
      // 报名活动
      wx.showModal({
        title: '确认报名',
        content: '确定要报名该活动吗？',
        success: (res) => {
          if (res.confirm) {
            wx.showLoading({ title: '处理中...' })
            api.registerActivity(this.activityId).then(() => {
              wx.hideLoading()
              wx.showToast({ title: '报名成功', icon: 'success' })
              this.setData({ isRegistered: true, registrationCount: this.data.registrationCount + 1 })
            }).catch(() => {
              wx.hideLoading()
              wx.showToast({ title: '报名失败', icon: 'none' })
            })
          }
        }
      })
    }
  },

  // 刷新签到码
  onRefreshQRCode() {
    wx.showModal({
      title: '刷新签到码',
      content: '刷新后旧二维码将失效，确定要刷新吗？',
      success: (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '刷新中...' })
          api.refreshSignCode(this.activityId).then(newSignCode => {
            wx.hideLoading()
            wx.showToast({ title: '刷新成功', icon: 'success' })
            // 更新签到码并重绘二维码
            const activity = this.data.activity
            activity.signCode = newSignCode
            this.setData({ activity })
            this.drawQRCode(newSignCode)
          }).catch(err => {
            wx.hideLoading()
            wx.showToast({ title: err.message || '刷新失败', icon: 'none' })
          })
        }
      }
    })
  }
})