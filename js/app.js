/**
 * 全景图片查看器主应用
 * 整合文件上传和全景查看功能
 */

class PanoramaApp {
    constructor() {
        // 应用状态
        this.state = {
            currentImage: null,
            isViewerActive: false,
            isFullscreen: false,
            autoRotate: false,
            viewerInitialized: false
        };
        
        // 模块实例
        this.uploader = null;
        this.viewer = null;
        
        // DOM 元素
        this.elements = {
            uploadSection: null,
            viewerSection: null,
            imageInfo: null,
            actionButtons: null,
            autoRotateBtn: null,
            fullscreenBtn: null,
            resetBtn: null,
            downloadBtn: null,
            newImageBtn: null,
            errorModal: null,
            successToast: null,
            loadingOverlay: null
        };
        
        // 初始化应用
        this.init();
    }
    
    /**
     * 初始化应用
     */
    async init() {
        try {
            console.log('初始化全景图片查看器应用...');
            
            // 检查浏览器支持
            this.checkBrowserSupport();
            
            // 获取DOM元素
            this.getDOMElements();
            
            // 初始化模块
            await this.initModules();
            
            // 绑定事件
            this.bindEvents();
            
            // 设置初始状态
            this.setInitialState();
            
            console.log('应用初始化完成');
            
        } catch (error) {
            console.error('应用初始化失败:', error);
            this.showError('应用初始化失败: ' + error.message);
        }
    }
    
    /**
     * 检查浏览器支持
     */
    checkBrowserSupport() {
        const support = FileUploader.checkBrowserSupport();
        
        if (!support.all) {
            const missing = [];
            if (!support.fileAPI) missing.push('File API');
            if (!support.dragDrop) missing.push('拖拽上传');
            if (!support.formData) missing.push('FormData');
            
            throw new Error(`浏览器不支持以下功能: ${missing.join(', ')}`);
        }
        
        // 检查 WebGL 支持
        if (!this.checkWebGLSupport()) {
            throw new Error('浏览器不支持 WebGL，无法显示3D全景图');
        }
    }
    
    /**
     * 检查 WebGL 支持
     */
    checkWebGLSupport() {
        try {
            const canvas = document.createElement('canvas');
            return !!(window.WebGLRenderingContext && 
                     (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')));
        } catch (e) {
            return false;
        }
    }
    
    /**
     * 获取DOM元素
     */
    getDOMElements() {
        this.elements = {
            uploadSection: document.getElementById('uploadSection'),
            viewerSection: document.getElementById('viewerSection'),
            imageInfo: document.getElementById('imageInfo'),
            actionButtons: document.getElementById('actionButtons'),
            autoRotateBtn: document.getElementById('autoRotateBtn'),
            fullscreenBtn: document.getElementById('fullscreenBtn'),
            backToHomeBtn: document.getElementById('backToHomeBtn'),
            errorModal: document.getElementById('errorModal'),
            successToast: document.getElementById('successToast'),
            loadingOverlay: document.getElementById('loadingOverlay')
        };
        
        // 检查必需元素
        const required = ['uploadSection', 'viewerSection'];
        for (const key of required) {
            if (!this.elements[key]) {
                throw new Error(`必需的DOM元素未找到: ${key}`);
            }
        }
    }
    
    /**
     * 初始化模块
     */
    async initModules() {
        // 初始化文件上传器
        this.uploader = new FileUploader({
            maxFileSize: 50 * 1024 * 1024, // 50MB
            allowedTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
        });
        
        // 设置上传器回调
        this.uploader.onFileSelect = this.onFileSelect.bind(this);
        this.uploader.onUploadStart = this.onUploadStart.bind(this);
        this.uploader.onUploadProgress = this.onUploadProgress.bind(this);
        this.uploader.onUploadComplete = this.onUploadComplete.bind(this);
        this.uploader.onUploadError = this.onUploadError.bind(this);
        this.uploader.onValidationError = this.onValidationError.bind(this);
        
        console.log('文件上传器初始化完成');
    }
    
    /**
     * 绑定事件
     */
    bindEvents() {
        // 操作按钮事件
        if (this.elements.autoRotateBtn) {
            this.elements.autoRotateBtn.addEventListener('click', this.toggleAutoRotate.bind(this));
        }
        
        if (this.elements.fullscreenBtn) {
            this.elements.fullscreenBtn.addEventListener('click', this.toggleFullscreen.bind(this));
        }
        
        if (this.elements.backToHomeBtn) {
            this.elements.backToHomeBtn.addEventListener('click', this.backToHome.bind(this));
        }
        
        // 全屏事件
        document.addEventListener('fullscreenchange', this.onFullscreenChange.bind(this));
        document.addEventListener('webkitfullscreenchange', this.onFullscreenChange.bind(this));
        document.addEventListener('mozfullscreenchange', this.onFullscreenChange.bind(this));
        document.addEventListener('MSFullscreenChange', this.onFullscreenChange.bind(this));
        
        // 键盘事件
        document.addEventListener('keydown', this.onKeyDown.bind(this));
        
        // 窗口大小变化
        window.addEventListener('resize', this.onWindowResize.bind(this));
        
        // 错误模态框关闭
        if (this.elements.errorModal) {
            const closeBtn = this.elements.errorModal.querySelector('#modalClose');
            if (closeBtn) {
                closeBtn.addEventListener('click', () => this.hideError());
            }
            
            const okBtn = this.elements.errorModal.querySelector('#modalOkBtn');
            if (okBtn) {
                okBtn.addEventListener('click', () => this.hideError());
            }
            
            this.elements.errorModal.addEventListener('click', (e) => {
                if (e.target === this.elements.errorModal) {
                    this.hideError();
                }
            });
        }
    }
    
    /**
     * 设置初始状态
     */
    setInitialState() {
        this.showUploadSection();
        this.hideViewerSection();
        this.updateActionButtons();
    }
    
    /**
     * 文件选择回调
     */
    onFileSelect(file) {
        console.log('文件已选择:', file.name);
        this.showLoading('准备加载图片...');
    }
    
    /**
     * 上传开始回调
     */
    onUploadStart(file) {
        console.log('开始上传文件:', file.name);
        this.showLoading('正在加载图片...');
    }
    
    /**
     * 上传进度回调
     */
    onUploadProgress(progress, status) {
        this.showLoading(`${status} ${Math.round(progress)}%`);
    }
    
    /**
     * 上传完成回调
     */
    async onUploadComplete(imageData) {
        try {
            console.log('文件上传完成:', imageData);
            
            this.state.currentImage = imageData;
            
            // 初始化全景查看器（内部会调用 showViewerSection）
            await this.initViewer();
            
            // 加载全景图片
            await this.loadPanoramaImage(imageData.url);
            
            // 更新界面
            this.hideUploadSection();
            this.updateImageInfo(imageData);
            this.updateActionButtons();
            
            this.hideLoading();
            this.showSuccess('全景图片加载成功！');
            
        } catch (error) {
            console.error('图片加载失败:', error);
            this.hideLoading();
            this.showError('图片加载失败: ' + error.message);
        }
    }
    
    /**
     * 上传错误回调
     */
    onUploadError(error) {
        console.error('上传错误:', error);
        this.hideLoading();
        this.showError('文件上传失败: ' + error.message);
    }
    
    /**
     * 验证错误回调
     */
    onValidationError(message) {
        this.showError(message);
    }
    
    /**
     * 初始化全景查看器
     */
    async initViewer() {
        if (this.state.viewerInitialized) return;
        
        try {
            // 确保查看器区域已经显示
            this.showViewerSection();
            
            // 等待DOM更新
            await new Promise(resolve => setTimeout(resolve, 50));
            
            const canvas = document.getElementById('panoramaCanvas');
            if (!canvas) {
                throw new Error('全景画布元素未找到');
            }
            
            // 检查画布的父容器
            const container = canvas.parentElement;
            if (!container) {
                throw new Error('画布容器未找到');
            }
            
            console.log('容器尺寸:', container.clientWidth, 'x', container.clientHeight);
            
            this.viewer = new PanoramaViewer({
                canvas: canvas,
                autoRotate: false,
                rotateSpeed: 0.5,
                zoomSpeed: 1.0,
                minDistance: 1,
                maxDistance: 10
            });
            
            // 设置查看器回调
            this.viewer.onLoadStart = () => {
                this.showLoading('正在加载全景图片...');
            };
            
            this.viewer.onLoadProgress = (progress) => {
                this.showLoading(`加载中... ${Math.round(progress)}%`);
            };
            
            this.viewer.onLoadComplete = () => {
                this.hideLoading();
                console.log('全景图片加载完成');
            };
            
            this.viewer.onLoadError = (error) => {
                this.hideLoading();
                this.showError('全景图片加载失败: ' + error.message);
            };
            
            this.state.viewerInitialized = true;
            console.log('全景查看器初始化完成');
            
        } catch (error) {
            console.error('全景查看器初始化失败:', error);
            throw error;
        }
    }
    
    /**
     * 加载全景图片
     */
    async loadPanoramaImage(imageUrl) {
        if (!this.viewer) {
            throw new Error('全景查看器未初始化');
        }
        
        return this.viewer.loadImage(imageUrl);
    }
    
    /**
     * 显示上传区域
     */
    showUploadSection() {
        if (this.elements.uploadSection) {
            this.elements.uploadSection.style.display = 'flex';
        }
    }
    
    /**
     * 隐藏上传区域
     */
    hideUploadSection() {
        if (this.elements.uploadSection) {
            this.elements.uploadSection.style.display = 'none';
        }
    }
    
    /**
     * 显示查看器区域
     */
    showViewerSection() {
        if (this.elements.viewerSection) {
            this.elements.viewerSection.style.display = 'block';
            this.state.isViewerActive = true;
        }
    }
    
    /**
     * 隐藏查看器区域
     */
    hideViewerSection() {
        if (this.elements.viewerSection) {
            this.elements.viewerSection.style.display = 'none';
            this.state.isViewerActive = false;
        }
    }
    
    /**
     * 更新图片信息
     */
    updateImageInfo(imageData) {
        if (!this.elements.imageInfo) return;
        
        const info = `
            <div class="info-item">
                <span class="info-label">文件名:</span>
                <span class="info-value">${imageData.name}</span>
            </div>
            <div class="info-item">
                <span class="info-label">尺寸:</span>
                <span class="info-value">${imageData.width} × ${imageData.height}</span>
            </div>
            <div class="info-item">
                <span class="info-label">大小:</span>
                <span class="info-value">${FileUploader.formatFileSize(imageData.size)}</span>
            </div>
            <div class="info-item">
                <span class="info-label">类型:</span>
                <span class="info-value">${imageData.type}</span>
            </div>
        `;
        
        this.elements.imageInfo.innerHTML = info;
    }
    
    /**
     * 更新操作按钮状态
     */
    updateActionButtons() {
        const isActive = this.state.isViewerActive;
        
        if (this.elements.actionButtons) {
            this.elements.actionButtons.style.display = isActive ? 'flex' : 'none';
        }
        
        // 更新自动旋转按钮
        if (this.elements.autoRotateBtn) {
            this.elements.autoRotateBtn.classList.toggle('active', this.state.autoRotate);
        }
        
        // 更新全屏按钮
        if (this.elements.fullscreenBtn) {
            this.elements.fullscreenBtn.classList.toggle('active', this.state.isFullscreen);
        }
    }
    
    /**
     * 切换自动旋转
     */
    toggleAutoRotate() {
        if (!this.viewer) return;
        
        this.state.autoRotate = !this.state.autoRotate;
        this.viewer.setAutoRotate(this.state.autoRotate);
        this.updateActionButtons();
        
        console.log('自动旋转:', this.state.autoRotate ? '开启' : '关闭');
    }
    
    /**
     * 切换全屏
     */
    toggleFullscreen() {
        if (!this.state.isViewerActive) return;
        
        if (!this.state.isFullscreen) {
            this.enterFullscreen();
        } else {
            this.exitFullscreen();
        }
    }
    
    /**
     * 进入全屏
     */
    enterFullscreen() {
        const element = this.elements.viewerSection;
        if (!element) return;
        
        const requestFullscreen = element.requestFullscreen || 
                                 element.webkitRequestFullscreen || 
                                 element.mozRequestFullScreen || 
                                 element.msRequestFullscreen;
        
        if (requestFullscreen) {
            requestFullscreen.call(element);
        }
    }
    
    /**
     * 退出全屏
     */
    exitFullscreen() {
        const exitFullscreen = document.exitFullscreen || 
                              document.webkitExitFullscreen || 
                              document.mozCancelFullScreen || 
                              document.msExitFullscreen;
        
        if (exitFullscreen) {
            exitFullscreen.call(document);
        }
    }
    
    /**
     * 全屏状态变化
     */
    onFullscreenChange() {
        this.state.isFullscreen = !!(document.fullscreenElement || 
                                   document.webkitFullscreenElement || 
                                   document.mozFullScreenElement || 
                                   document.msFullscreenElement);
        
        this.updateActionButtons();
        
        if (this.viewer) {
            this.viewer.handleResize();
        }
    }
    
    /**
     * 重置视角
     */
    resetView() {
        if (this.viewer) {
            this.viewer.resetView();
            console.log('视角已重置');
        }
    }
    
    /**
     * 下载图片
     */
    downloadImage() {
        if (!this.state.currentImage) return;
        
        try {
            const link = document.createElement('a');
            link.href = this.state.currentImage.url;
            link.download = this.state.currentImage.name;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            this.showSuccess('图片下载已开始');
            
        } catch (error) {
            console.error('下载失败:', error);
            this.showError('图片下载失败');
        }
    }
    
    /**
     * 返回主页
     */
    backToHome() {
        console.log('返回主页');
        
        // 重置状态
        this.state.currentImage = null;
        this.state.isViewerActive = false;
        this.state.autoRotate = false;
        this.state.viewerInitialized = false; // 重置查看器初始化标志，允许重新初始化
        
        // 重置上传器
        if (this.uploader) {
            this.uploader.reset();
        }
        
        // 清理查看器实例
        if (this.viewer) {
            this.viewer.destroy(); // 完全销毁查看器实例
            this.viewer = null;
        }
        
        // 更新界面
        this.hideViewerSection();
        this.showUploadSection();
        this.updateActionButtons();
        
        if (this.elements.imageInfo) {
            this.elements.imageInfo.innerHTML = '';
        }
        
        console.log('已返回主页');
    }
    
    /**
     * 键盘事件处理
     */
    onKeyDown(e) {
        if (!this.state.isViewerActive) return;
        
        switch (e.key) {
            case 'Escape':
                if (this.state.isFullscreen) {
                    this.exitFullscreen();
                }
                break;
            case 'f':
            case 'F':
                this.toggleFullscreen();
                break;
            case 'r':
            case 'R':
                this.resetView();
                break;
            case 'a':
            case 'A':
                this.toggleAutoRotate();
                break;
            case 'n':
            case 'N':
                this.loadNewImage();
                break;
        }
    }
    
    /**
     * 窗口大小变化
     */
    onWindowResize() {
        if (this.viewer && this.state.isViewerActive) {
            this.viewer.handleResize();
        }
    }
    
    /**
     * 显示加载状态
     */
    showLoading(message = '加载中...') {
        if (this.elements.loadingOverlay) {
            const text = this.elements.loadingOverlay.querySelector('.loading-text');
            if (text) {
                text.textContent = message;
            }
            this.elements.loadingOverlay.style.display = 'flex';
        }
    }
    
    /**
     * 隐藏加载状态
     */
    hideLoading() {
        if (this.elements.loadingOverlay) {
            this.elements.loadingOverlay.style.display = 'none';
        }
    }
    
    /**
     * 显示错误信息
     */
    showError(message) {
        if (this.elements.errorModal) {
            const messageEl = this.elements.errorModal.querySelector('#errorMessage');
            if (messageEl) {
                messageEl.textContent = message;
            }
            this.elements.errorModal.style.display = 'flex';
        } else {
            alert('错误: ' + message);
        }
    }
    
    /**
     * 隐藏错误信息
     */
    hideError() {
        if (this.elements.errorModal) {
            this.elements.errorModal.style.display = 'none';
        }
    }
    
    /**
     * 显示成功提示
     */
    showSuccess(message) {
        if (this.elements.successToast) {
            const messageEl = this.elements.successToast.querySelector('.toast-message');
            if (messageEl) {
                messageEl.textContent = message;
            }
            
            this.elements.successToast.style.display = 'block';
            this.elements.successToast.classList.add('show');
            
            // 自动隐藏
            setTimeout(() => {
                this.hideSuccess();
            }, 3000);
        }
    }
    
    /**
     * 隐藏成功提示
     */
    hideSuccess() {
        if (this.elements.successToast) {
            this.elements.successToast.classList.remove('show');
            setTimeout(() => {
                this.elements.successToast.style.display = 'none';
            }, 300);
        }
    }
    
    /**
     * 获取应用状态
     */
    getState() {
        return { ...this.state };
    }
    
    /**
     * 销毁应用
     */
    destroy() {
        // 清理查看器
        if (this.viewer) {
            this.viewer.destroy();
            this.viewer = null;
        }
        
        // 重置上传器
        if (this.uploader) {
            this.uploader.reset();
            this.uploader = null;
        }
        
        // 清理状态
        this.state = {
            currentImage: null,
            isViewerActive: false,
            isFullscreen: false,
            autoRotate: false,
            viewerInitialized: false
        };
        
        console.log('应用已销毁');
    }
}

// 应用实例
let app = null;

// DOM 加载完成后初始化应用
document.addEventListener('DOMContentLoaded', async () => {
    try {
        app = new PanoramaApp();
        
        // 将应用实例暴露到全局，便于调试
        window.panoramaApp = app;
        
    } catch (error) {
        console.error('应用启动失败:', error);
        alert('应用启动失败: ' + error.message);
    }
});

// 页面卸载时清理资源
window.addEventListener('beforeunload', () => {
    if (app) {
        app.destroy();
    }
});