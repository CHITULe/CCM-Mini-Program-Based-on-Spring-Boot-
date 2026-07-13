const api = require('../../utils/api.js')

Page({
  data: {
    name: '',
    description: '',
    categoryIndex: 0,
    categories: ['学术科技', '文艺体育', '公益服务', '兴趣爱好', '其他'],
    maxMembers: 100
  },
  
  onNameInput(e) {
    this.setData({ name: e.detail.value })
  },
  
  onDescInput(e) {
    this.setData({ description: e.detail.value })
  },
  
  onCategoryChange(e) {
    this.setData({ categoryIndex: e.detail.value })
  },
  
  onMaxInput(e) {
    this.setData({ maxMembers: e.detail.value || 100 })
  },
  
  onSubmit() {
    const { name, description, categories, categoryIndex, maxMembers } = this.data
    if (!name) {
      wx.showToast({ title: '请输入社团名称', icon: 'none' })
      return
    }
    if (!description) {
      wx.showToast({ title: '请输入社团简介', icon: 'none' })
      return
    }
    
    wx.showLoading({ title: '创建中...' })
    api.request('/club/create', 'POST', {
      name,
      description,
      category: categories[categoryIndex],
      maxMembers: parseInt(maxMembers) || 100
    }).then(() => {
      wx.hideLoading()
      wx.showToast({ title: '创建成功', icon: 'success' })
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
    }).catch(err => {
      wx.hideLoading()
      console.error('创建失败:', err)
      wx.showToast({ 
        title: '创建失败: ' + (err.message || '未知错误'), 
        icon: 'none',
        duration: 3000
      })
    })
  }
})
