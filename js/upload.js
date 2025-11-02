/**
 * 文件上传模块
 * 支持拖拽上传和点击上传两种方式
 */

class FileUploader {
    constructor(options = {}) {
        // 配置选项
        this.options = {
            uploadAreaId: 'uploadArea',
            fileInputId: 'fileInput',
            uploadBtnId: 'uploadBtn',
            progressId: 'uploadProgress',
            progressFillId: 'progressFill',
            progressTextId: 'progressText',
            maxFileSize: 50 * 1024 * 1024, // 50MB
            allowedTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
            allowedExtensions: ['.jpg', '.jpeg', '.png', '.webp'],
            ...options
        };
        
        // DOM 元素
        this.uploadArea = null;
        this.fileInput = null;
        this.uploadBtn = null;
        this.progressContainer = null;
        this.progressFill = null;
        this.progressText = null;
        
        // 状态
        this.isUploading = false;
        this.dragCounter = 0;
        
        // 回调函数
        this.onFileSelect = null;
        this.onUploadStart = null;
        this.onUploadProgress = null;
        this.onUploadComplete = null;
        this.onUploadError = null;
        this.onValidationError = null;
        
        this.init();
    }
    
    /**
     * 初始化上传器
     */
    init() {
        try {
            // 获取DOM元素
            this.uploadArea = document.getElementById(this.options.uploadAreaId);
            this.fileInput = document.getElementById(this.options.fileInputId);
            this.uploadBtn = document.getElementById(this.options.uploadBtnId);
            this.progressContainer = document.getElementById(this.options.progressId);
            this.progressFill = document.getElementById(this.options.progressFillId);
            this.progressText = document.getElementById(this.options.progressTextId);
            
            if (!this.uploadArea || !this.fileInput || !this.uploadBtn) {
                throw new Error('必需的DOM元素未找到');
            }
            
            // 绑定事件
            this.bindEvents();
            
            console.log('文件上传器初始化成功');
            
        } catch (error) {
            console.error('文件上传器初始化失败:', error);
            throw error;
        }
    }
    
    /**
     * 绑定事件监听器
     */
    bindEvents() {
        // 添加一个标志来防止重复触发
        let isFileInputTriggered = false;
        
        // 点击上传按钮
        this.uploadBtn.addEventListener('click', (e) => {
            console.log('上传按钮被点击');
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
            
            if (!this.isUploading && !isFileInputTriggered) {
                isFileInputTriggered = true;
                console.log('触发文件选择对话框');
                this.fileInput.click();
                
                // 重置标志，允许下次点击
                setTimeout(() => {
                    isFileInputTriggered = false;
                }, 100);
            }
        });
        
        // 点击上传区域
        this.uploadArea.addEventListener('click', (e) => {
            console.log('上传区域被点击，目标:', e.target);
            
            // 如果点击的是按钮或按钮内的元素，则不执行
            if (e.target === this.uploadBtn || this.uploadBtn.contains(e.target)) {
                console.log('点击目标是按钮，跳过');
                return;
            }
            
            if (!this.isUploading && !isFileInputTriggered) {
                isFileInputTriggered = true;
                console.log('从上传区域触发文件选择对话框');
                this.fileInput.click();
                
                // 重置标志，允许下次点击
                setTimeout(() => {
                    isFileInputTriggered = false;
                }, 100);
            }
        });
        
        // 文件选择
        this.fileInput.addEventListener('change', (e) => {
            this.handleFileSelect(e.target.files);
        });
        
        // 拖拽事件
        this.uploadArea.addEventListener('dragenter', this.onDragEnter.bind(this));
        this.uploadArea.addEventListener('dragover', this.onDragOver.bind(this));
        this.uploadArea.addEventListener('dragleave', this.onDragLeave.bind(this));
        this.uploadArea.addEventListener('drop', this.onDrop.bind(this));
        
        // 阻止全局拖拽事件
        document.addEventListener('dragenter', this.preventDefaults.bind(this));
        document.addEventListener('dragover', this.preventDefaults.bind(this));
        document.addEventListener('dragleave', this.preventDefaults.bind(this));
        document.addEventListener('drop', this.preventDefaults.bind(this));
    }
    
    /**
     * 阻止默认事件
     */
    preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }
    
    /**
     * 拖拽进入事件
     */
    onDragEnter(e) {
        this.preventDefaults(e);
        this.dragCounter++;
        
        if (!this.isUploading) {
            this.uploadArea.classList.add('drag-over');
        }
    }
    
    /**
     * 拖拽悬停事件
     */
    onDragOver(e) {
        this.preventDefaults(e);
        
        if (!this.isUploading) {
            e.dataTransfer.dropEffect = 'copy';
        }
    }
    
    /**
     * 拖拽离开事件
     */
    onDragLeave(e) {
        this.preventDefaults(e);
        this.dragCounter--;
        
        if (this.dragCounter === 0) {
            this.uploadArea.classList.remove('drag-over');
        }
    }
    
    /**
     * 拖拽放下事件
     */
    onDrop(e) {
        this.preventDefaults(e);
        this.dragCounter = 0;
        this.uploadArea.classList.remove('drag-over');
        
        if (this.isUploading) return;
        
        const files = e.dataTransfer.files;
        this.handleFileSelect(files);
    }
    
    /**
     * 处理文件选择
     */
    handleFileSelect(files) {
        if (!files || files.length === 0) return;
        
        // 只处理第一个文件
        const file = files[0];
        
        // 验证文件
        const validation = this.validateFile(file);
        if (!validation.valid) {
            this.showValidationError(validation.error);
            return;
        }
        
        // 触发文件选择回调
        if (this.onFileSelect) {
            this.onFileSelect(file);
        }
        
        // 开始处理文件
        this.processFile(file);
    }
    
    /**
     * 验证文件
     */
    validateFile(file) {
        // 检查文件类型
        if (!this.options.allowedTypes.includes(file.type)) {
            return {
                valid: false,
                error: `不支持的文件类型。支持的格式：${this.options.allowedExtensions.join(', ')}`
            };
        }
        
        // 检查文件扩展名
        const fileName = file.name.toLowerCase();
        const hasValidExtension = this.options.allowedExtensions.some(ext => 
            fileName.endsWith(ext.toLowerCase())
        );
        
        if (!hasValidExtension) {
            return {
                valid: false,
                error: `不支持的文件扩展名。支持的格式：${this.options.allowedExtensions.join(', ')}`
            };
        }
        
        // 检查文件大小
        if (file.size > this.options.maxFileSize) {
            const maxSizeMB = Math.round(this.options.maxFileSize / (1024 * 1024));
            return {
                valid: false,
                error: `文件大小超过限制。最大支持 ${maxSizeMB}MB`
            };
        }
        
        return { valid: true };
    }
    
    /**
     * 显示验证错误
     */
    showValidationError(message) {
        console.error('文件验证失败:', message);
        
        if (this.onValidationError) {
            this.onValidationError(message);
        }
    }
    
    /**
     * 处理文件
     */
    processFile(file) {
        this.isUploading = true;
        this.showProgress(true);
        this.updateProgress(0, '准备上传...');
        
        // 触发上传开始回调
        if (this.onUploadStart) {
            this.onUploadStart(file);
        }
        
        // 使用 FileReader 读取文件
        const reader = new FileReader();
        
        reader.onloadstart = () => {
            this.updateProgress(0, '开始读取文件...');
        };
        
        reader.onprogress = (e) => {
            if (e.lengthComputable) {
                const progress = (e.loaded / e.total) * 100;
                this.updateProgress(progress, `读取中... ${Math.round(progress)}%`);
                
                if (this.onUploadProgress) {
                    this.onUploadProgress(progress, '读取中');
                }
            }
        };
        
        reader.onload = (e) => {
            try {
                this.updateProgress(100, '文件读取完成');
                
                // 创建图片对象验证
                const img = new Image();
                
                img.onload = () => {
                    // 图片加载成功
                    const imageData = {
                        file: file,
                        url: e.target.result,
                        name: file.name,
                        size: file.size,
                        type: file.type,
                        width: img.width,
                        height: img.height,
                        uploadTime: new Date()
                    };
                    
                    this.uploadComplete(imageData);
                };
                
                img.onerror = () => {
                    this.uploadError(new Error('无效的图片文件'));
                };
                
                img.src = e.target.result;
                
            } catch (error) {
                this.uploadError(error);
            }
        };
        
        reader.onerror = () => {
            this.uploadError(new Error('文件读取失败'));
        };
        
        // 开始读取文件
        reader.readAsDataURL(file);
    }
    
    /**
     * 上传完成
     */
    uploadComplete(imageData) {
        this.isUploading = false;
        this.updateProgress(100, '上传完成');
        
        // 延迟隐藏进度条
        setTimeout(() => {
            this.showProgress(false);
        }, 1000);
        
        // 触发上传完成回调
        if (this.onUploadComplete) {
            this.onUploadComplete(imageData);
        }
        
        console.log('文件上传完成:', imageData);
    }
    
    /**
     * 上传错误
     */
    uploadError(error) {
        this.isUploading = false;
        this.showProgress(false);
        
        console.error('文件上传失败:', error);
        
        // 触发上传错误回调
        if (this.onUploadError) {
            this.onUploadError(error);
        }
    }
    
    /**
     * 显示/隐藏进度条
     */
    showProgress(show) {
        if (this.progressContainer) {
            this.progressContainer.style.display = show ? 'block' : 'none';
        }
    }
    
    /**
     * 更新进度
     */
    updateProgress(progress, text) {
        if (this.progressFill) {
            this.progressFill.style.width = `${progress}%`;
        }
        
        if (this.progressText) {
            this.progressText.textContent = text || `${Math.round(progress)}%`;
        }
    }
    
    /**
     * 重置上传器
     */
    reset() {
        this.isUploading = false;
        this.dragCounter = 0;
        this.fileInput.value = '';
        this.uploadArea.classList.remove('drag-over');
        this.showProgress(false);
        this.updateProgress(0, '');
    }
    
    /**
     * 设置上传状态
     */
    setUploading(uploading) {
        this.isUploading = uploading;
        
        if (uploading) {
            this.uploadArea.classList.add('disabled');
            this.uploadBtn.classList.add('disabled');
        } else {
            this.uploadArea.classList.remove('disabled');
            this.uploadBtn.classList.remove('disabled');
        }
    }
    
    /**
     * 获取支持的文件类型信息
     */
    getSupportedTypes() {
        return {
            types: this.options.allowedTypes,
            extensions: this.options.allowedExtensions,
            maxSize: this.options.maxFileSize,
            maxSizeMB: Math.round(this.options.maxFileSize / (1024 * 1024))
        };
    }
    
    /**
     * 格式化文件大小
     */
    static formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
    
    /**
     * 检查浏览器支持
     */
    static checkBrowserSupport() {
        const support = {
            fileAPI: !!(window.File && window.FileReader && window.FileList && window.Blob),
            dragDrop: 'draggable' in document.createElement('div'),
            formData: !!window.FormData
        };
        
        support.all = support.fileAPI && support.dragDrop && support.formData;
        
        return support;
    }
}

// 导出类供其他模块使用
window.FileUploader = FileUploader;