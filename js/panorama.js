/**
 * 全景图片查看器模块
 * 基于 Three.js 实现 360 度全景图片查看功能
 */

class PanoramaViewer {
    constructor(options) {
        // 支持两种调用方式：
        // 1. new PanoramaViewer(containerId, canvasId) - 旧方式
        // 2. new PanoramaViewer({canvas: element, ...}) - 新方式
        if (typeof options === 'string') {
            // 旧方式：两个字符串参数
            const containerId = options;
            const canvasId = arguments[1];
            this.container = document.getElementById(containerId);
            this.canvas = document.getElementById(canvasId);
        } else if (options && typeof options === 'object') {
            // 新方式：配置对象
            if (options.canvas) {
                this.canvas = options.canvas;
                // 查找画布的父容器
                this.container = this.canvas.parentElement;
                while (this.container && !this.container.classList.contains('viewer-container')) {
                    this.container = this.container.parentElement;
                }
                // 如果没找到特定容器，使用画布的直接父元素
                if (!this.container) {
                    this.container = this.canvas.parentElement;
                }
            } else if (options.containerId && options.canvasId) {
                this.container = document.getElementById(options.containerId);
                this.canvas = document.getElementById(options.canvasId);
            }
            
            // 应用其他配置选项
            this.autoRotate = options.autoRotate || false;
            this.autoRotateSpeed = options.rotateSpeed || 0.5;
        } else {
            throw new Error('PanoramaViewer 构造函数需要有效的参数');
        }
        
        // 验证必需的DOM元素
        if (!this.canvas) {
            throw new Error('画布元素未找到，请确保传入正确的canvas元素或ID');
        }
        
        if (!this.container) {
            throw new Error('容器元素未找到，请确保画布有有效的父容器');
        }
        
        // Three.js 核心对象
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.sphere = null;
        this.texture = null;
        
        // 控制相关
        this.isMouseDown = false;
        this.mouseX = 0;
        this.mouseY = 0;
        this.targetRotationX = 0;
        this.targetRotationY = 0;
        this.rotationX = 0;
        this.rotationY = 0;
        
        // 缩放相关
        this.minFov = 30;
        this.maxFov = 100;
        this.targetFov = 75;
        
        // 自动旋转（使用传入的配置或默认值）
        this.autoRotate = this.autoRotate || false;
        this.autoRotateSpeed = this.autoRotateSpeed || 0.5;
        
        // 触摸控制
        this.touches = [];
        this.lastTouchDistance = 0;
        
        // 状态
        this.isInitialized = false;
        this.isLoading = false;
        
        // 回调函数
        this.onLoadStart = null;
        this.onLoadComplete = null;
        this.onLoadError = null;
        
        // 延迟初始化，确保DOM元素已经渲染
        this.initAsync();
    }
    
    /**
     * 异步初始化，确保DOM元素已经渲染
     */
    async initAsync() {
        // 等待下一个事件循环，确保DOM已经渲染
        await new Promise(resolve => setTimeout(resolve, 0));
        
        // 检查容器是否有有效的尺寸
        if (!this.waitForContainerReady()) {
            // 如果容器还没准备好，等待一段时间再试
            await new Promise(resolve => setTimeout(resolve, 100));
            if (!this.waitForContainerReady()) {
                throw new Error('容器元素尺寸无效，请确保容器已正确显示');
            }
        }
        
        this.init();
    }
    
    /**
     * 检查容器是否准备就绪
     */
    waitForContainerReady() {
        if (!this.container || !this.canvas) {
            return false;
        }
        
        const containerWidth = this.container.clientWidth;
        const containerHeight = this.container.clientHeight;
        
        return containerWidth > 0 && containerHeight > 0;
    }
    
    /**
     * 初始化 Three.js 场景
     */
    init() {
        try {
            // 再次检查容器尺寸
            const containerWidth = this.container.clientWidth;
            const containerHeight = this.container.clientHeight;
            
            if (containerWidth <= 0 || containerHeight <= 0) {
                throw new Error(`容器尺寸无效: ${containerWidth}x${containerHeight}`);
            }
            
            // 创建场景
            this.scene = new THREE.Scene();
            
            // 创建相机 - 优化全景图片查看体验
            this.camera = new THREE.PerspectiveCamera(
                75, // FOV
                containerWidth / containerHeight, // 宽高比
                0.1, // 近裁剪面
                1000 // 远裁剪面
            );
            // 将相机置于球体中心，面向前方
            this.camera.position.set(0, 0, 0);
            this.camera.rotation.set(0, 0, 0);
            
            // 创建渲染器
            this.renderer = new THREE.WebGLRenderer({
                canvas: this.canvas,
                antialias: true,
                alpha: false
            });
            this.renderer.setSize(containerWidth, containerHeight);
            this.renderer.setPixelRatio(window.devicePixelRatio);
            
            // 创建球体几何体 - 优化分段数以提高全景图片渲染质量
            // 参数：半径, 水平分段数, 垂直分段数
            const geometry = new THREE.SphereGeometry(500, 64, 32);
            // 翻转几何体，使纹理在内侧显示（全景图片需要从内部观看）
            geometry.scale(-1, 1, 1);
            
            // 创建材质 - 初始化时使用正面渲染避免黑屏
            const material = new THREE.MeshBasicMaterial({
                color: 0x808080, // 初始灰色，便于调试和显示
                side: THREE.FrontSide, // 初始使用正面渲染，避免黑屏
                transparent: false,
                opacity: 1.0
            });
            
            // 创建球体网格
            this.sphere = new THREE.Mesh(geometry, material);
            this.scene.add(this.sphere);
            
            // 绑定事件
            this.bindEvents();
            
            // 开始渲染循环
            this.animate();
            
            this.isInitialized = true;
            console.log('全景查看器初始化成功');
            
        } catch (error) {
            console.error('全景查看器初始化失败:', error);
            throw error;
        }
    }
    
    /**
     * 绑定鼠标和触摸事件
     */
    bindEvents() {
        // 鼠标事件
        this.canvas.addEventListener('mousedown', this.onMouseDown.bind(this));
        this.canvas.addEventListener('mousemove', this.onMouseMove.bind(this));
        this.canvas.addEventListener('mouseup', this.onMouseUp.bind(this));
        this.canvas.addEventListener('wheel', this.onMouseWheel.bind(this));
        
        // 触摸事件
        this.canvas.addEventListener('touchstart', this.onTouchStart.bind(this));
        this.canvas.addEventListener('touchmove', this.onTouchMove.bind(this));
        this.canvas.addEventListener('touchend', this.onTouchEnd.bind(this));
        
        // 窗口大小变化事件
        window.addEventListener('resize', this.onWindowResize.bind(this));
        
        // 阻止右键菜单
        this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
        
        // 阻止拖拽默认行为
        this.canvas.addEventListener('dragstart', (e) => e.preventDefault());
    }
    
    /**
     * 鼠标按下事件
     */
    onMouseDown(event) {
        event.preventDefault();
        this.isMouseDown = true;
        this.mouseX = event.clientX;
        this.mouseY = event.clientY;
        this.canvas.style.cursor = 'grabbing';
    }
    
    /**
     * 鼠标移动事件
     */
    onMouseMove(event) {
        if (!this.isMouseDown) return;
        
        event.preventDefault();
        
        const deltaX = event.clientX - this.mouseX;
        const deltaY = event.clientY - this.mouseY;
        
        this.targetRotationX += deltaX * 0.01;
        this.targetRotationY += deltaY * 0.01;
        
        // 限制垂直旋转角度
        this.targetRotationY = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, this.targetRotationY));
        
        this.mouseX = event.clientX;
        this.mouseY = event.clientY;
    }
    
    /**
     * 鼠标释放事件
     */
    onMouseUp(event) {
        event.preventDefault();
        this.isMouseDown = false;
        this.canvas.style.cursor = 'grab';
    }
    
    /**
     * 鼠标滚轮事件
     */
    onMouseWheel(event) {
        event.preventDefault();
        
        const delta = event.deltaY > 0 ? 1 : -1;
        this.targetFov += delta * 5;
        this.targetFov = Math.max(this.minFov, Math.min(this.maxFov, this.targetFov));
    }
    
    /**
     * 触摸开始事件
     */
    onTouchStart(event) {
        event.preventDefault();
        
        this.touches = Array.from(event.touches);
        
        if (this.touches.length === 1) {
            // 单指拖拽
            this.mouseX = this.touches[0].clientX;
            this.mouseY = this.touches[0].clientY;
            this.isMouseDown = true;
        } else if (this.touches.length === 2) {
            // 双指缩放
            this.lastTouchDistance = this.getTouchDistance();
            this.isMouseDown = false;
        }
    }
    
    /**
     * 触摸移动事件
     */
    onTouchMove(event) {
        event.preventDefault();
        
        this.touches = Array.from(event.touches);
        
        if (this.touches.length === 1 && this.isMouseDown) {
            // 单指拖拽
            const deltaX = this.touches[0].clientX - this.mouseX;
            const deltaY = this.touches[0].clientY - this.mouseY;
            
            this.targetRotationX += deltaX * 0.01;
            this.targetRotationY += deltaY * 0.01;
            
            this.targetRotationY = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, this.targetRotationY));
            
            this.mouseX = this.touches[0].clientX;
            this.mouseY = this.touches[0].clientY;
            
        } else if (this.touches.length === 2) {
            // 双指缩放
            const currentDistance = this.getTouchDistance();
            const deltaDistance = currentDistance - this.lastTouchDistance;
            
            this.targetFov -= deltaDistance * 0.1;
            this.targetFov = Math.max(this.minFov, Math.min(this.maxFov, this.targetFov));
            
            this.lastTouchDistance = currentDistance;
        }
    }
    
    /**
     * 触摸结束事件
     */
    onTouchEnd(event) {
        event.preventDefault();
        this.touches = Array.from(event.touches);
        
        if (this.touches.length === 0) {
            this.isMouseDown = false;
        }
    }
    
    /**
     * 获取两个触摸点之间的距离
     */
    getTouchDistance() {
        if (this.touches.length < 2) return 0;
        
        const dx = this.touches[0].clientX - this.touches[1].clientX;
        const dy = this.touches[0].clientY - this.touches[1].clientY;
        
        return Math.sqrt(dx * dx + dy * dy);
    }
    
    /**
     * 窗口大小变化事件
     */
    onWindowResize() {
        if (!this.isInitialized) return;
        
        const width = this.container.clientWidth;
        const height = this.container.clientHeight;
        
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        
        this.renderer.setSize(width, height);
    }

    /**
     * 处理窗口大小变化（onWindowResize 的别名，用于兼容性）
     */
    handleResize() {
        this.onWindowResize();
    }
    
    /**
     * 加载全景图片
     */
    loadPanorama(imageUrl, onProgress = null) {
        if (this.isLoading) {
            console.warn('正在加载图片，请稍候...');
            return Promise.reject(new Error('正在加载图片'));
        }
        
        return new Promise((resolve, reject) => {
            this.isLoading = true;
            
            // 触发加载开始回调
            if (this.onLoadStart) {
                this.onLoadStart();
            }
            
            // 创建纹理加载器
            const loader = new THREE.TextureLoader();
            
            // 设置进度回调
            if (onProgress) {
                loader.manager.onProgress = (url, loaded, total) => {
                    const progress = (loaded / total) * 100;
                    onProgress(progress);
                };
            }
            
            // 加载纹理
            loader.load(
                imageUrl,
                (texture) => {
                    try {
                        // 设置纹理属性 - 优化全景图片显示
                        texture.wrapS = THREE.ClampToEdgeWrapping;
                        texture.wrapT = THREE.ClampToEdgeWrapping;
                        texture.repeat.set(1, 1);
                        
                        // 设置纹理过滤器以提高全景图片质量
                        texture.minFilter = THREE.LinearFilter;
                        texture.magFilter = THREE.LinearFilter;
                        texture.generateMipmaps = false;
                        texture.format = THREE.RGBFormat;
                        
                        // 应用纹理到球体 - 确保全景图片正确显示
                        this.sphere.material.map = texture;
                        this.sphere.material.color.setHex(0xffffff); // 设置为白色以显示纹理
                        // 由于球体已经翻转(scale(-1,1,1))，使用FrontSide即可正确显示全景图片
                        this.sphere.material.side = THREE.FrontSide; 
                        this.sphere.material.needsUpdate = true;
                        
                        // 保存纹理引用
                        this.texture = texture;
                        
                        this.isLoading = false;
                        
                        // 触发加载完成回调
                        if (this.onLoadComplete) {
                            this.onLoadComplete(texture);
                        }
                        
                        console.log('全景图片加载成功');
                        resolve(texture);
                        
                    } catch (error) {
                        this.isLoading = false;
                        console.error('全景图片处理失败:', error);
                        
                        if (this.onLoadError) {
                            this.onLoadError(error);
                        }
                        
                        reject(error);
                    }
                },
                (progress) => {
                    // 加载进度
                    if (onProgress && progress.total > 0) {
                        const percent = (progress.loaded / progress.total) * 100;
                        onProgress(percent);
                    }
                },
                (error) => {
                    this.isLoading = false;
                    console.error('全景图片加载失败:', error);
                    
                    if (this.onLoadError) {
                        this.onLoadError(error);
                    }
                    
                    reject(error);
                }
            );
        });
    }
    
    /**
     * 重置视角
     */
    resetView() {
        this.targetRotationX = 0;
        this.targetRotationY = 0;
        this.targetFov = 75;
    }
    
    /**
     * 加载图片（loadPanorama 的别名，用于兼容性）
     */
    loadImage(imageUrl, onProgress = null) {
        return this.loadPanorama(imageUrl, onProgress);
    }
    
    /**
     * 设置自动旋转
     */
    setAutoRotate(enabled, speed = 0.5) {
        this.autoRotate = enabled;
        this.autoRotateSpeed = speed;
    }
    
    /**
     * 获取当前视角信息
     */
    getViewInfo() {
        return {
            rotationX: this.rotationX,
            rotationY: this.rotationY,
            fov: this.camera.fov,
            autoRotate: this.autoRotate
        };
    }
    
    /**
     * 设置视角
     */
    setView(rotationX, rotationY, fov) {
        this.targetRotationX = rotationX || 0;
        this.targetRotationY = rotationY || 0;
        this.targetFov = fov || 75;
    }
    
    /**
     * 渲染循环
     */
    animate() {
        requestAnimationFrame(this.animate.bind(this));
        
        if (!this.isInitialized) return;
        
        // 平滑过渡旋转
        this.rotationX += (this.targetRotationX - this.rotationX) * 0.1;
        this.rotationY += (this.targetRotationY - this.rotationY) * 0.1;
        
        // 自动旋转
        if (this.autoRotate && !this.isMouseDown) {
            this.targetRotationX += this.autoRotateSpeed * 0.01;
        }
        
        // 应用旋转
        this.camera.rotation.order = 'YXZ';
        this.camera.rotation.y = this.rotationX;
        this.camera.rotation.x = this.rotationY;
        
        // 平滑过渡缩放
        const currentFov = this.camera.fov;
        const newFov = currentFov + (this.targetFov - currentFov) * 0.1;
        
        if (Math.abs(newFov - currentFov) > 0.1) {
            this.camera.fov = newFov;
            this.camera.updateProjectionMatrix();
        }
        
        // 渲染场景
        this.renderer.render(this.scene, this.camera);
    }
    
    /**
     * 销毁查看器
     */
    destroy() {
        if (this.renderer) {
            this.renderer.dispose();
        }
        
        if (this.texture) {
            this.texture.dispose();
        }
        
        if (this.sphere && this.sphere.geometry) {
            this.sphere.geometry.dispose();
        }
        
        if (this.sphere && this.sphere.material) {
            this.sphere.material.dispose();
        }
        
        // 移除事件监听器
        window.removeEventListener('resize', this.onWindowResize.bind(this));
        
        this.isInitialized = false;
        console.log('全景查看器已销毁');
    }
    
    /**
     * 获取画布截图
     */
    getScreenshot(format = 'image/png', quality = 0.9) {
        if (!this.renderer) return null;
        
        return this.renderer.domElement.toDataURL(format, quality);
    }
    
    /**
     * 设置画布样式
     */
    setCanvasStyle(cursor = 'grab') {
        if (this.canvas) {
            this.canvas.style.cursor = cursor;
        }
    }
}

// 导出类供其他模块使用
window.PanoramaViewer = PanoramaViewer;