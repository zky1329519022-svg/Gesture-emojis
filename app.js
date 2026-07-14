/**
 * 表情包动作生成器 (Gesture Emojis) 主应用逻辑
 */

document.addEventListener("DOMContentLoaded", () => {
    // 页面元素获取
    const video = document.getElementById("webcam");
    const canvasOverlay = document.getElementById("canvas-overlay");
    const ctxOverlay = canvasOverlay.getContext("2d");
    
    const previewCanvas = document.getElementById("preview-canvas");
    const ctxPreview = previewCanvas.getContext("2d");
    
    // UI 控制元素
    const btnStart = document.getElementById("btn-start");
    const btnCapture = document.getElementById("btn-capture");
    const btnDownload = document.getElementById("btn-download");
    const btnCopy = document.getElementById("btn-copy");
    const cameraSelect = document.getElementById("camera-select");
    const templateContainer = document.getElementById("template-list");
    const textInput = document.getElementById("meme-text");
    const textColorInput = document.getElementById("text-color");
    const textSizeInput = document.getElementById("text-size");
    const thresholdInput = document.getElementById("binary-threshold");
    const thresholdValue = document.getElementById("threshold-value");
    
    const gestureIndicator = document.getElementById("current-gesture");
    const gestureLabel = document.getElementById("gesture-label");
    const countdownOverlay = document.getElementById("countdown-overlay");
    const countdownText = document.getElementById("countdown-text");
    
    // 加载提示
    const loadingOverlay = document.getElementById("loading-overlay");

    // 全局状态
    let stream = null;
    let hands = null;
    let cameraHelper = null;
    let activeTemplate = "panda"; // panda, doge, pepe
    let capturedImage = null; // 缓存拍摄的原始人脸图像数据
    let gestureDetector = new GestureDetector();
    let lastGesture = "NONE";
    let gestureStartTime = 0;
    const GESTURE_TRIGGER_DELAY = 1500; // 手势保持 1.5 秒触发自动拍照
    let isCountingDown = false;
    let faceDetectionBox = { x: 0, y: 0, width: 0, height: 0 }; // 估算的人脸区域

    // 表情包模板数据
    const templates = {
        panda: {
            name: "经典熊猫头",
            src: "assets/panda_template.jpg",
            defaultText: "拿来吧你！",
            faceRect: { x: 165, y: 170, w: 170, h: 170, r: 85 } // 脸部放置的圆形/椭圆区域
        },
        doge: {
            name: "神烦狗 Doge",
            src: "assets/doge_template.jpg",
            defaultText: "让我康康是谁在点赞",
            faceRect: { x: 60, y: 60, w: 180, h: 180, r: 90 }
        },
        pepe: {
            name: "悲伤蛙 Pepe",
            src: "assets/pepe_template.jpg",
            defaultText: "我太难了",
            faceRect: { x: 155, y: 145, w: 180, h: 180, r: 90 }
        }
    };

    // 预加载所有模板图片
    const loadedImages = {};
    let loadedCount = 0;
    const totalTemplates = Object.keys(templates).length;

    Object.entries(templates).forEach(([key, info]) => {
        const img = new Image();
        img.src = info.src;
        img.onload = () => {
            loadedImages[key] = img;
            loadedCount++;
            if (loadedCount === totalTemplates) {
                console.log("所有表情包底图加载完成");
                // 渲染一次默认模板
                generateMeme();
            }
        };
        img.onerror = () => {
            console.error(`无法加载模板: ${info.src}`);
        };
    });

    // 初始化摄像头列表
    async function getCameras() {
        try {
            const devices = await navigator.mediaDevices.enumerateDevices();
            const videoDevices = devices.filter(device => device.kind === "videoinput");
            cameraSelect.innerHTML = "";
            videoDevices.forEach((device, index) => {
                const option = document.createElement("option");
                option.value = device.deviceId;
                option.text = device.label || `摄像头 ${index + 1}`;
                cameraSelect.appendChild(option);
            });
        } catch (err) {
            console.error("枚举摄像头失败", err);
        }
    }

    // 开启摄像头与 MediaPipe
    async function startCamera(deviceId = null) {
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
        }

        const constraints = {
            video: deviceId ? { deviceId: { exact: deviceId } } : { facingMode: "user" }
        };

        try {
            stream = await navigator.mediaDevices.getUserMedia(constraints);
            video.srcObject = stream;
            video.play();
            
            // 隐藏加载
            loadingOverlay.classList.add("hidden");

            // 初始化 MediaPipe
            if (!hands) {
                initMediaPipe();
            }
        } catch (err) {
            console.error("启动摄像头失败", err);
            alert("无法访问摄像头，请检查权限设置！");
            loadingOverlay.classList.add("hidden");
        }
    }

    // 初始化 MediaPipe Hands
    function initMediaPipe() {
        hands = new Hands({
            locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
        });

        hands.setOptions({
            maxNumHands: 1,
            modelComplexity: 1,
            minDetectionConfidence: 0.65,
            minTrackingConfidence: 0.65
        });

        hands.onResults(onHandResults);

        // 使用 requestAnimationFrame 驱动 MediaPipe 处理
        async function sendFrames() {
            if (video.readyState >= 2) {
                await hands.send({ image: video });
            }
            requestAnimationFrame(sendFrames);
        }
        requestAnimationFrame(sendFrames);
    }

    // 处理 MediaPipe 返回的结果
    function onHandResults(results) {
        // 同步画布大小
        if (canvasOverlay.width !== video.videoWidth) {
            canvasOverlay.width = video.videoWidth;
            canvasOverlay.height = video.videoHeight;
        }

        ctxOverlay.clearRect(0, 0, canvasOverlay.width, canvasOverlay.height);

        let detectedGesture = { name: "NONE", label: "未检测到手部", emojiText: "动起来！", memeType: "panda" };

        if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
            const landmarks = results.multiHandLandmarks[0];
            
            // 1. 绘制酷炫的科技感手部骨架
            drawSkeleton(landmarks);

            // 2. 检测手势
            detectedGesture = gestureDetector.detect(landmarks);
            
            // 3. 计算用于拍照的手部/脸部包围盒 (根据手腕和手指范围来估计，人脸一般在手掌上方)
            calculateFaceBox(landmarks);
        } else {
            // 没有手时，默认脸部框在视频中央
            faceDetectionBox = {
                x: video.videoWidth * 0.25,
                y: video.videoHeight * 0.1,
                width: video.videoWidth * 0.5,
                height: video.videoHeight * 0.6
            };
        }

        // 更新 UI 手势状态
        updateGestureUI(detectedGesture);

        // 手势触发拍照逻辑
        handleGestureTrigger(detectedGesture);
    }

    // 绘制渐变发光的科技感手部骨架
    function drawSkeleton(landmarks) {
        const width = canvasOverlay.width;
        const height = canvasOverlay.height;

        // 连线关系
        const connections = [
            [0, 1], [1, 2], [2, 3], [3, 4], // 大拇指
            [0, 5], [5, 6], [6, 7], [7, 8], // 食指
            [5, 9], [9, 10], [10, 11], [11, 12], // 中指
            [9, 13], [13, 14], [14, 15], [15, 16], // 无名指
            [13, 17], [17, 18], [18, 19], [19, 20], // 小指
            [0, 17] // 手掌底部
        ];

        // 1. 绘制关节点连线 (带渐变霓虹效果)
        ctxOverlay.lineWidth = 4;
        ctxOverlay.lineCap = "round";
        ctxOverlay.shadowBlur = 10;
        ctxOverlay.shadowColor = "rgba(6, 182, 212, 0.8)"; // 赛博青发光

        connections.forEach(([i, j]) => {
            const p1 = landmarks[i];
            const p2 = landmarks[j];
            
            const grad = ctxOverlay.createLinearGradient(p1.x * width, p1.y * height, p2.x * width, p2.y * height);
            grad.addColorStop(0, "#06b6d4"); // 青色
            grad.addColorStop(1, "#8b5cf6"); // 紫色
            ctxOverlay.strokeStyle = grad;

            ctxOverlay.beginPath();
            ctxOverlay.moveTo(p1.x * width, p1.y * height);
            ctxOverlay.lineTo(p2.x * width, p2.y * height);
            ctxOverlay.stroke();
        });

        // 2. 绘制关节点 (彩色发光圆点)
        ctxOverlay.shadowBlur = 15;
        landmarks.forEach((lm, index) => {
            ctxOverlay.beginPath();
            ctxOverlay.arc(lm.x * width, lm.y * height, 6, 0, 2 * Math.PI);
            
            // 指尖用紫色，关节用青色
            if ([4, 8, 12, 16, 20].includes(index)) {
                ctxOverlay.fillStyle = "#a78bfa";
                ctxOverlay.shadowColor = "#8b5cf6";
            } else {
                ctxOverlay.fillStyle = "#22d3ee";
                ctxOverlay.shadowColor = "#06b6d4";
            }
            ctxOverlay.fill();
        });

        // 重置 shadow 避免影响其他绘制
        ctxOverlay.shadowBlur = 0;
    }

    // 粗略估算人脸的大致位置（人脸一般在手腕上方）
    function calculateFaceBox(landmarks) {
        const width = canvasOverlay.width;
        const height = canvasOverlay.height;
        
        // 找到手部最上方和最左最右的边界
        let minX = 1.0, maxX = 0.0, minY = 1.0;
        landmarks.forEach(lm => {
            if (lm.x < minX) minX = lm.x;
            if (lm.x > maxX) maxX = lm.x;
            if (lm.y < minY) minY = lm.y;
        });

        // 手的中心和宽度
        const handCenterX = (minX + maxX) / 2 * width;
        const handWidth = (maxX - minX) * width;

        // 预估人脸在手腕/手掌上方偏上区域，大小根据手部大小自适应
        const faceWidth = Math.max(160, handWidth * 1.5);
        const faceHeight = faceWidth * 1.2;
        const faceX = handCenterX - faceWidth / 2;
        // 人脸 y 坐标一般在手部最高点再往上一些，但避免超出画面
        const faceY = Math.max(10, minY * height - faceHeight * 0.9);

        faceDetectionBox = {
            x: Math.max(0, Math.min(width - faceWidth, faceX)),
            y: Math.max(0, Math.min(height - faceHeight, faceY)),
            width: faceWidth,
            height: faceHeight
        };

        // 在 overlay 上画一个科技感的对焦框
        drawFocusBox(faceDetectionBox.x, faceDetectionBox.y, faceDetectionBox.width, faceDetectionBox.height);
    }

    // 绘制科技感对焦框
    function drawFocusBox(x, y, w, h) {
        ctxOverlay.strokeStyle = "rgba(139, 92, 246, 0.6)"; // 紫色半透明
        ctxOverlay.lineWidth = 2;
        ctxOverlay.setLineDash([10, 10]);
        ctxOverlay.strokeRect(x, y, w, h);
        ctxOverlay.setLineDash([]);

        // 四角装饰线
        const len = 15;
        ctxOverlay.strokeStyle = "#8b5cf6";
        ctxOverlay.lineWidth = 4;
        
        // 左上角
        ctxOverlay.beginPath();
        ctxOverlay.moveTo(x, y + len);
        ctxOverlay.lineTo(x, y);
        ctxOverlay.lineTo(x + len, y);
        ctxOverlay.stroke();

        // 右上角
        ctxOverlay.beginPath();
        ctxOverlay.moveTo(x + w, y + len);
        ctxOverlay.lineTo(x + w, y);
        ctxOverlay.lineTo(x + w - len, y);
        ctxOverlay.stroke();

        // 左下角
        ctxOverlay.beginPath();
        ctxOverlay.moveTo(x, y + h - len);
        ctxOverlay.lineTo(x, y + h);
        ctxOverlay.lineTo(x + len, y + h);
        ctxOverlay.stroke();

        // 右下角
        ctxOverlay.beginPath();
        ctxOverlay.moveTo(x + w, y + h - len);
        ctxOverlay.lineTo(x + w, y + h);
        ctxOverlay.lineTo(x + w - len, y + h);
        ctxOverlay.stroke();
    }

    // 更新手势识别的 UI 显示
    function updateGestureUI(gesture) {
        if (gesture.name === "NONE" || gesture.name === "UNKNOWN") {
            gestureIndicator.textContent = "🖐️";
            gestureLabel.textContent = "请做出手势...";
            gestureLabel.className = "text-gray-400 font-medium";
        } else {
            const emojis = {
                THUMBS_UP: "👍",
                VICTORY: "✌️",
                OK: "👌",
                FINGER_HEART: "🫰",
                ROCK: "🤘",
                FIST: "✊",
                OPEN_HAND: "🖐️"
            };
            gestureIndicator.textContent = emojis[gesture.name] || "✨";
            gestureLabel.textContent = `检测到：${gesture.label}`;
            gestureLabel.className = "text-cyan-400 font-bold animate-pulse";
        }
    }

    // 手势保持触发自动拍照
    function handleGestureTrigger(gesture) {
        if (gesture.name === "NONE" || gesture.name === "UNKNOWN") {
            lastGesture = "NONE";
            return;
        }

        if (gesture.name !== lastGesture) {
            lastGesture = gesture.name;
            gestureStartTime = Date.now();
        } else {
            // 手势相同，检查保持时间
            const duration = Date.now() - gestureStartTime;
            if (duration >= GESTURE_TRIGGER_DELAY && !isCountingDown) {
                // 触发自动拍照！
                // 自动选择匹配的表情包模板
                if (gesture.memeType && templates[gesture.memeType]) {
                    selectTemplate(gesture.memeType);
                }
                
                // 设置默认文字
                if (templates[activeTemplate]) {
                    textInput.value = gesture.emojiText || templates[activeTemplate].defaultText;
                }
                
                startCaptureCountdown();
            }
        }
    }

    // 启动拍照倒计时
    function startCaptureCountdown() {
        if (isCountingDown) return;
        isCountingDown = true;
        
        countdownOverlay.classList.remove("hidden");
        let count = 3;
        countdownText.textContent = count;
        
        // 播放个倒计时音效（如有需要，此处用小震动或动画代替）
        countdownText.classList.add("scale-150");
        setTimeout(() => countdownText.classList.remove("scale-150"), 100);

        const timer = setInterval(() => {
            count--;
            if (count > 0) {
                countdownText.textContent = count;
                countdownText.classList.add("scale-150");
                setTimeout(() => countdownText.classList.remove("scale-150"), 100);
            } else {
                clearInterval(timer);
                countdownText.textContent = "📸";
                
                // 执行拍照
                capturePhoto();
                
                setTimeout(() => {
                    countdownOverlay.classList.add("hidden");
                    isCountingDown = false;
                }, 500);
            }
        }, 1000);
    }

    // 截取人脸区域照片
    function capturePhoto() {
        // 创建临时画布截取人脸
        const tempCanvas = document.createElement("canvas");
        const tempCtx = tempCanvas.getContext("2d");
        
        const box = faceDetectionBox;
        tempCanvas.width = box.width;
        tempCanvas.height = box.height;

        // 画视频画面（由于前置摄像头镜面翻转，需要做镜像）
        tempCtx.translate(box.width, 0);
        tempCtx.scale(-1, 1);
        
        // 对应在视频源上的坐标需要翻转过来 (镜像)
        const srcX = video.videoWidth - box.x - box.width;
        
        tempCtx.drawImage(
            video, 
            srcX, box.y, box.width, box.height, 
            0, 0, box.width, box.height
        );

        // 保存人脸图片数据
        capturedImage = tempCanvas.toDataURL("image/png");

        // 合成表情包
        generateMeme();
    }

    // 核心：合成表情包
    function generateMeme() {
        const template = templates[activeTemplate];
        const bgImg = loadedImages[activeTemplate];
        
        if (!bgImg) return;

        // 清空画布
        ctxPreview.fillStyle = "#ffffff";
        ctxPreview.fillRect(0, 0, previewCanvas.width, previewCanvas.height);

        // 1. 绘制表情包背景底图
        ctxPreview.drawImage(bgImg, 0, 0, previewCanvas.width, previewCanvas.height);

        // 2. 如果已拍摄人脸，则将人脸处理并融合进去
        if (capturedImage) {
            const faceImg = new Image();
            faceImg.src = capturedImage;
            faceImg.onload = () => {
                // 创建一个离屏 Canvas 对人脸进行滤镜处理
                const offCanvas = document.createElement("canvas");
                const offCtx = offCanvas.getContext("2d");
                const rect = template.faceRect;
                
                offCanvas.width = rect.w;
                offCanvas.height = rect.h;

                // 先将人脸画在离屏 Canvas 上，裁剪成椭圆/圆形
                offCtx.beginPath();
                offCtx.arc(rect.w / 2, rect.h / 2, rect.r, 0, Math.PI * 2);
                offCtx.clip();
                offCtx.drawImage(faceImg, 0, 0, rect.w, rect.h);

                // 应用滤镜
                if (activeTemplate === "panda") {
                    // 熊猫头表情包使用黑白漫画高对比度滤镜
                    applyPandaComicFilter(offCtx, rect.w, rect.h);
                } else if (activeTemplate === "pepe") {
                    // 悲伤蛙做绿脸偏色或漫画半色调处理，为了保留喜感，这里也应用黑白线条风或高阶黑白
                    applyPandaComicFilter(offCtx, rect.w, rect.h);
                } else {
                    // Doge 保留一点彩色，但是做手绘油画/高对比度彩色滤镜
                    applyDogeColorFilter(offCtx, rect.w, rect.h);
                }

                // 将处理后的人脸画到主预览画布的指定脸部区域
                // 熊猫头和 Pepe 的背景如果是白色，可以通过混合模式 multiply 叠加，或者直接覆盖
                if (activeTemplate === "panda") {
                    ctxPreview.drawImage(offCanvas, rect.x, rect.y);
                } else {
                    // Doge/Pepe 模板可以用圆形裁剪来贴
                    ctxPreview.save();
                    ctxPreview.drawImage(offCanvas, rect.x, rect.y);
                    ctxPreview.restore();
                }

                // 3. 绘制文字 (人脸加载完后绘制，保证文字在最上层)
                drawMemeText();
            };
        } else {
            // 没有拍摄人脸时，只画底图和默认文字
            drawMemeText();
        }
    }

    // 熊猫头专属：黑白漫画二值化描边滤镜
    function applyPandaComicFilter(ctx, w, h) {
        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData.data;
        const threshold = parseInt(thresholdInput.value);

        // 1. 灰度化 + 阈值二值化 + 对比度拉伸
        for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i+1];
            const b = data[i+2];
            
            // 心理学灰度公式
            let gray = 0.299 * r + 0.587 * g + 0.114 * b;
            
            // 对比度拉伸与阈值处理：让黑色更黑，白色更白，中间带过渡
            let val;
            if (gray < threshold - 30) {
                val = 0; // 纯黑
            } else if (gray > threshold + 30) {
                val = 255; // 纯白
            } else {
                // 渐变过渡区，增加素描手绘感
                val = ((gray - (threshold - 30)) / 60) * 255;
            }
            
            data[i] = data[i+1] = data[i+2] = val;
        }

        ctx.putImageData(imgData, 0, 0);
    }

    // Doge 专属：炫酷的复古手绘/高饱和彩色滤镜
    function applyDogeColorFilter(ctx, w, h) {
        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData.data;

        for (let i = 0; i < data.length; i += 4) {
            let r = data[i];
            let g = data[i+1];
            let b = data[i+2];

            // 增加饱和度和高对比度
            const factor = 1.5; // 对比度系数
            r = Math.min(255, Math.max(0, 128 + factor * (r - 128)));
            g = Math.min(255, Math.max(0, 128 + factor * (g - 128)));
            b = Math.min(255, Math.max(0, 128 + factor * (b - 128)));

            // 略微调黄，迎合 Doge 的暖色调
            r = Math.min(255, r * 1.1);
            g = Math.min(255, g * 1.05);

            data[i] = r;
            data[i+1] = g;
            data[i+2] = b;
        }

        ctx.putImageData(imgData, 0, 0);
    }

    // 绘制表情包文字 (带黑/白描边，居中，底部)
    function drawMemeText() {
        const text = textInput.value.trim() || templates[activeTemplate].defaultText;
        const color = textColorInput.value;
        const size = parseInt(textSizeInput.value);

        ctxPreview.font = `bold ${size}px "Microsoft YaHei", "PingFang SC", sans-serif`;
        ctxPreview.textAlign = "center";
        ctxPreview.textBaseline = "bottom";

        // 设置描边和填充
        ctxPreview.strokeStyle = color === "#ffffff" ? "#000000" : "#ffffff";
        ctxPreview.lineWidth = Math.ceil(size / 8);
        ctxPreview.fillStyle = color;

        // 文字排版（如果太长自动折行）
        const maxWidth = previewCanvas.width - 40;
        const words = text.split("");
        let line = "";
        const lines = [];

        for (let n = 0; n < words.length; n++) {
            let testLine = line + words[n];
            let metrics = ctxPreview.measureText(testLine);
            if (metrics.width > maxWidth && n > 0) {
                lines.push(line);
                line = words[n];
            } else {
                line = testLine;
            }
        }
        lines.push(line);

        // 从下往上绘制多行文本
        const lineHeight = size * 1.2;
        const yStart = previewCanvas.height - 20;

        for (let i = 0; i < lines.length; i++) {
            const y = yStart - (lines.length - 1 - i) * lineHeight;
            ctxPreview.strokeText(lines[i], previewCanvas.width / 2, y);
            ctxPreview.fillText(lines[i], previewCanvas.width / 2, y);
        }
    }

    // 切换表情包底图模板
    function selectTemplate(key) {
        if (!templates[key]) return;
        
        activeTemplate = key;

        // 更新激活样式的 DOM
        document.querySelectorAll(".template-card").forEach(card => {
            if (card.dataset.key === key) {
                card.classList.add("border-purple-500", "scale-105", "shadow-purple-500/20");
                card.classList.remove("border-transparent");
            } else {
                card.classList.remove("border-purple-500", "scale-105", "shadow-purple-500/20");
                card.classList.add("border-transparent");
            }
        });

        // 重置文字和参数
        textInput.value = templates[key].defaultText;

        // 重新生成预览
        generateMeme();
    }

    // 绑定 UI 交互事件
    function bindEvents() {
        // 开始捕获摄像头
        btnStart.addEventListener("click", () => {
            loadingOverlay.classList.remove("hidden");
            getCameras().then(() => {
                const selectedCam = cameraSelect.value;
                startCamera(selectedCam);
            });
            btnStart.classList.add("hidden");
            document.getElementById("control-panel").classList.remove("opacity-50", "pointer-events-none");
        });

        // 切换摄像头设备
        cameraSelect.addEventListener("change", () => {
            startCamera(cameraSelect.value);
        });

        // 手动拍照按钮
        btnCapture.addEventListener("click", () => {
            startCaptureCountdown();
        });

        // 下载表情包
        btnDownload.addEventListener("click", () => {
            const dataUrl = previewCanvas.toDataURL("image/png");
            const link = document.createElement("a");
            link.download = `gesture_meme_${Date.now()}.png`;
            link.href = dataUrl;
            link.click();
        });

        // 复制表情包到剪贴板
        btnCopy.addEventListener("click", async () => {
            try {
                previewCanvas.toBlob(async (blob) => {
                    const item = new ClipboardItem({ "image/png": blob });
                    await navigator.clipboard.write([item]);
                    
                    // 显示复制成功反馈
                    const origText = btnCopy.innerHTML;
                    btnCopy.innerHTML = "<span>✅ 已复制到剪贴板!</span>";
                    btnCopy.classList.add("bg-green-600/30", "border-green-500");
                    setTimeout(() => {
                        btnCopy.innerHTML = origText;
                        btnCopy.classList.remove("bg-green-600/30", "border-green-500");
                    }, 2000);
                }, "image/png");
            } catch (err) {
                console.error("复制失败", err);
                alert("复制失败，您的浏览器可能不支持直接复制图像到剪贴板。请尝试下载图片。");
            }
        });

        // 输入框与滑块实时监听
        textInput.addEventListener("input", generateMeme);
        textColorInput.addEventListener("input", generateMeme);
        textSizeInput.addEventListener("input", generateMeme);
        
        thresholdInput.addEventListener("input", (e) => {
            thresholdValue.textContent = e.target.value;
            generateMeme();
        });

        // 模板点击切换事件
        document.querySelectorAll(".template-card").forEach(card => {
            card.addEventListener("click", () => {
                selectTemplate(card.dataset.key);
            });
        });
    }

    // 启动执行
    bindEvents();
});
