# 全景图片查看器

一个基于 Web 技术的全景图片查看器，支持 360° 全景图片的交互式查看。使用 Three.js 技术实现流畅的 3D 渲染效果，支持鼠标和触摸操作控制视角。


## ✨ 主要功能

- 🖼️ **全景图片查看**: 支持 360° 全景图片查看，流畅的 3D 渲染效果
- 📁 **文件上传**: 支持拖拽上传和点击上传两种方式
- 🎮 **交互控制**: 鼠标拖拽控制视角，滚轮缩放，支持触摸设备
- 🔄 **自动旋转**: 可开启自动旋转模式，自动展示全景图片
- 🖥️ **全屏模式**: 支持全屏查看，提供沉浸式观看体验
- 📱 **响应式设计**: 完美适配桌面和移动设备
- ⌨️ **键盘快捷键**: 支持键盘快捷操作
- 🎨 **现代化UI**: 深蓝色主题，简洁美观的界面设计

## 🚀 快速开始

### 在线预览

访问 [演示地址](http://panorama.hanfp.top/) 体验全景图片查看器。

### 本地运行

1. **克隆项目**
   ```bash
   git clone <repository-url>
   cd PanoramaPhotoViewer
   ```

2. **启动本地服务器**
   ```bash
   # 使用 Python
   python -m http.server 8080
   
   # 或使用 Node.js
   npx serve -p 8080
   
   # 或使用 PHP
   php -S localhost:8080
   ```

3. **访问应用**
   
   打开浏览器访问 `http://localhost:8080`

## 📁 项目结构

```
PanoramaPhotoViewer/
├── index.html              # 主页面
├── help.html               # 帮助页面
├── css/
│   └── style.css           # 样式文件
├── js/
│   ├── app.js              # 主应用逻辑
│   ├── panorama.js         # 全景查看器模块
│   └── upload.js           # 文件上传模块
├── lib/
│   └── three.min.js        # Three.js 库
├── assets/
│   ├── icons/              # 图标资源
│   └── images/             # 图片资源
├── uploads/                # 上传文件目录
├── nginx.conf              # Nginx 配置文件
├── DEPLOYMENT.md           # 部署指南
└── README.md               # 项目说明
```

## 🎯 使用说明

### 上传全景图片

1. **拖拽上传**: 将全景图片文件直接拖拽到上传区域
2. **点击上传**: 点击上传区域或"选择文件"按钮选择图片

### 查看全景图片

- **视角控制**: 按住鼠标左键拖拽改变视角方向
- **缩放控制**: 使用鼠标滚轮进行缩放操作
- **触摸操作**: 移动设备上支持单指拖拽和双指缩放

### 功能按钮

- **自动旋转**: 开启/关闭自动旋转模式
- **全屏模式**: 进入/退出全屏查看模式
- **重置视角**: 将视角重置到初始位置
- **下载图片**: 下载当前查看的全景图片
- **加载新图片**: 返回上传界面，加载新的全景图片

### 键盘快捷键

| 快捷键 | 功能 |
|--------|------|
| `F` | 切换全屏模式 |
| `R` | 重置视角 |
| `A` | 切换自动旋转 |
| `N` | 加载新图片 |
| `ESC` | 退出全屏 |

## 🔧 技术规格

### 支持的图片格式
- JPG / JPEG
- PNG
- WebP

### 系统要求
- **最大文件大小**: 50 MB
- **推荐分辨率**: 2048×1024 或更高
- **图片比例**: 2:1 (等距圆柱投影)

### 浏览器支持
- Chrome 60+
- Firefox 55+
- Safari 12+
- Edge 79+
- 移动浏览器 (iOS Safari 12+, Android Chrome 60+)

### 技术栈
- **前端**: HTML5, CSS3, JavaScript (ES6+)
- **3D 渲染**: Three.js
- **构建工具**: 无需构建，原生 Web 技术
- **服务器**: 任何静态文件服务器

## 🚀 部署指南

### 快速部署

1. **上传文件**: 将项目文件上传到 Web 服务器
2. **配置服务器**: 参考 `nginx.conf` 配置文件
3. **设置权限**: 确保文件具有正确的读取权限
4. **访问应用**: 通过域名或 IP 地址访问

### Nginx 部署

```bash
# 复制配置文件
sudo cp nginx.conf /etc/nginx/sites-available/panorama-viewer

# 启用站点
sudo ln -s /etc/nginx/sites-available/panorama-viewer /etc/nginx/sites-enabled/

# 重新加载配置
sudo nginx -t && sudo systemctl reload nginx
```

### Docker 部署

```bash
# 构建镜像
docker build -t panorama-viewer .

# 运行容器
docker run -d -p 80:80 --name panorama-viewer panorama-viewer
```

详细部署说明请参考 [DEPLOYMENT.md](DEPLOYMENT.md)。

## 🎨 自定义配置

### 修改主题颜色

编辑 `css/style.css` 文件中的 CSS 变量：

```css
:root {
    --primary-color: #2563eb;      /* 主色调 */
    --secondary-color: #1e40af;    /* 次要色调 */
    --bg-primary: #0f172a;         /* 主背景色 */
    --bg-secondary: #1e293b;       /* 次要背景色 */
}
```

### 调整上传限制

修改 `js/upload.js` 中的配置：

```javascript
const uploader = new FileUploader({
    maxFileSize: 50 * 1024 * 1024,  // 文件大小限制
    allowedTypes: ['image/jpeg', 'image/png', 'image/webp']  // 支持的文件类型
});
```

### 自定义查看器设置

修改 `js/panorama.js` 中的默认参数：

```javascript
const viewer = new PanoramaViewer({
    autoRotate: false,      // 自动旋转
    rotateSpeed: 0.5,       // 旋转速度
    zoomSpeed: 1.0,         // 缩放速度
    minDistance: 1,         // 最小缩放距离
    maxDistance: 10         // 最大缩放距离
});
```

## 🐛 常见问题

### Q: 图片加载很慢怎么办？
A: 全景图片通常文件较大，建议：
- 压缩图片文件大小
- 使用 WebP 格式
- 启用服务器 Gzip 压缩

### Q: 图片显示异常？
A: 请确保：
- 图片是标准的等距圆柱投影格式
- 图片比例为 2:1
- 文件格式受支持

### Q: 移动设备上操作不流畅？
A: 建议：
- 使用较小尺寸的图片
- 确保设备性能足够
- 关闭其他占用资源的应用

### Q: 浏览器不支持？
A: 需要浏览器支持：
- WebGL 技术
- File API
- 现代 JavaScript (ES6+)

## 🤝 贡献指南

欢迎提交 Issue 和 Pull Request！


### 代码规范

- 使用 ES6+ 语法
- 遵循现有代码风格
- 添加必要的注释
- 确保代码可读性

## 📄 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情。

## 🙏 致谢

- [Three.js](https://threejs.org/) - 3D 图形库
- [MDN Web Docs](https://developer.mozilla.org/) - Web 技术文档
- 所有贡献者和用户的支持


**享受全景图片的沉浸式体验！** 🌟
