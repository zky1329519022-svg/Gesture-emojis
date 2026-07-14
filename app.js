/**
 * 表情包动作检索器 (Gesture Emojis Retrieval) 主应用逻辑
 */

document.addEventListener("DOMContentLoaded", () => {
    // 页面元素获取
    const video = document.getElementById("webcam");
    const canvasOverlay = document.getElementById("canvas-overlay");
    const ctxOverlay = canvasOverlay.getContext("2d");
    
    const previewCanvas = document.getElementById("preview-canvas");
    const ctxPreview = previewCanvas.getContext("2d");
    
    // UI 控制元素
    const btnDownload = document.getElementById("btn-download");
    const btnCopy = document.getElementById("btn-copy");
    const btnStart = document.getElementById("btn-start");
    const cameraSelect = document.getElementById("camera-select");
    const textInput = document.getElementById("meme-text");
    const textColorInput = document.getElementById("text-color");
    const textSizeInput = document.getElementById("text-size");
    
    const gestureIndicator = document.getElementById("current-gesture");
    const gestureLabel = document.getElementById("gesture-label");
    const loadingOverlay = document.getElementById("loading-overlay");

    // 全局状态
    let stream = null;
    let hands = null;
    let activeTemplate = "panda_victory"; // 默认激活经典耶
    let gestureDetector = new GestureDetector();
    let isAutoSwitching = true; // 允许手势自动切换模板

    // 表情包模板列表
    const templates = {
        panda_victory: {
            name: "经典 耶",
            src: "assets/panda_victory.jpg",
            gesture: "VICTORY"
        },
        doge_thumbs_up: {
            name: "给力点赞",
            src: "assets/doge_thumbs_up.jpg",
            gesture: "THUMBS_UP"
        },
        pepe_heart: {
            name: "可爱比心",
            src: "assets/pepe_heart.jpg",
            gesture: "FINGER_HEART"
        },
        panda_ok: {
            name: "没问题 OK",
            src: "assets/panda_ok.jpg",
            gesture: "OK"
        },
        doge_rock: {
            name: "燥起来 Rock",
            src: "assets/doge_rock.jpg",
            gesture: "ROCK"
        },
        pepe_fist: {
            name: "奥利给 Fist",
            src: "assets/pepe_fist.jpg",
            gesture: "FIST"
        },
        panda_open: {
            name: "拿来吧你",
            src: "assets/panda_open.jpg",
            gesture: "OPEN_HAND"
        }
    };

    // 手势到模板 key 的映射
    const gestureToTemplateMap = {
        "VICTORY": "panda_victory",
        "THUMBS_UP": "doge_thumbs_up",
        "FINGER_HEART": "pepe_heart",
        "OK": "panda_ok",
        "ROCK": "doge_rock",
        "FIST": "pepe_fist",
        "OPEN_HAND": "panda_open"
    };

    // 预加载所有表情包图片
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
                console.log("所有表情包图片加载完成");
                generateMeme();
            }
        };
        img.onerror = () => {
            console.error(`无法加载表情包: ${info.src}`);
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
            minDetectionConfidence: 0.6,
            minTrackingConfidence: 0.6
        });

        hands.onResults(onHandResults);

        // 使用 requestAnimationFrame 驱动 MediaPipe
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

        let detectedGesture = { name: "NONE", label: "未检测到手部", emojiText: "挥挥手！" };

        if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
            const landmarks = results.multiHandLandmarks[0];
            
            // 1. 绘制科技感手部骨架
            drawSkeleton(landmarks);

            // 2. 检测手势
            detectedGesture = gestureDetector.detect(landmarks);
        }

        // 更新 UI 手势状态
        updateGestureUI(detectedGesture);

        // 手势触发表情包自动检索与切换
        handleGestureSwitch(detectedGesture);
    }

    // 绘制渐变发光的手部骨骼线
    function drawSkeleton(landmarks) {
        const width = canvasOverlay.width;
        const height = canvasOverlay.height;

        const connections = [
            [0, 1], [1, 2], [2, 3], [3, 4], // 大拇指
            [0, 5], [5, 6], [6, 7], [7, 8], // 食指
            [5, 9], [9, 10], [10, 11], [11, 12], // 中指
            [9, 13], [13, 14], [14, 15], [15, 16], // 无名指
            [13, 17], [17, 18], [18, 19], [19, 20], // 小指
            [0, 17]
        ];

        // 绘制关节点连线
        ctxOverlay.lineWidth = 4;
        ctxOverlay.lineCap = "round";
        ctxOverlay.shadowBlur = 10;
        ctxOverlay.shadowColor = "rgba(6, 182, 212, 0.8)"; // 赛博青发光

        connections.forEach(([i, j]) => {
            const p1 = landmarks[i];
            const p2 = landmarks[j];
            
            const grad = ctxOverlay.createLinearGradient(p1.x * width, p1.y * height, p2.x * width, p2.y * height);
            grad.addColorStop(0, "#06b6d4");
            grad.addColorStop(1, "#8b5cf6");
            ctxOverlay.strokeStyle = grad;

            ctxOverlay.beginPath();
            ctxOverlay.moveTo(p1.x * width, p1.y * height);
            ctxOverlay.lineTo(p2.x * width, p2.y * height);
            ctxOverlay.stroke();
        });

        // 绘制关节点
        ctxOverlay.shadowBlur = 15;
        landmarks.forEach((lm, index) => {
            ctxOverlay.beginPath();
            ctxOverlay.arc(lm.x * width, lm.y * height, 6, 0, 2 * Math.PI);
            
            if ([4, 8, 12, 16, 20].includes(index)) {
                ctxOverlay.fillStyle = "#a78bfa";
                ctxOverlay.shadowColor = "#8b5cf6";
            } else {
                ctxOverlay.fillStyle = "#22d3ee";
                ctxOverlay.shadowColor = "#06b6d4";
            }
            ctxOverlay.fill();
        });

        ctxOverlay.shadowBlur = 0;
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
            gestureLabel.textContent = `当前匹配：${gesture.label}`;
            gestureLabel.className = "text-cyan-400 font-bold animate-pulse";
        }
    }

    // 根据检测手势自动切换表情包
    function handleGestureSwitch(gesture) {
        if (!isAutoSwitching) return;
        
        const mappedTemplate = gestureToTemplateMap[gesture.name];
        if (mappedTemplate && mappedTemplate !== activeTemplate) {
            selectTemplate(mappedTemplate);
        }
    }

    // 核心：在预览画布上渲染当前表情包和叠加的自定义配文
    function generateMeme() {
        const bgImg = loadedImages[activeTemplate];
        if (!bgImg) return;

        // 清空画布
        ctxPreview.clearRect(0, 0, previewCanvas.width, previewCanvas.height);

        // 1. 画整张表情包大图
        ctxPreview.drawImage(bgImg, 0, 0, previewCanvas.width, previewCanvas.height);

        // 2. 绘制二次创作的弹幕文本（如果有的话，画在顶部以避开原本的表情包文字）
        const extraText = textInput.value.trim();
        if (extraText) {
            const size = parseInt(textSizeInput.value);
            const color = textColorInput.value;

            ctxPreview.font = `bold ${size}px "Microsoft YaHei", "PingFang SC", sans-serif`;
            ctxPreview.textAlign = "center";
            ctxPreview.textBaseline = "top";

            // 黑白对比描边效果
            ctxPreview.strokeStyle = color === "#ffffff" ? "#000000" : "#ffffff";
            ctxPreview.lineWidth = Math.ceil(size / 8);
            ctxPreview.fillStyle = color;

            const x = previewCanvas.width / 2;
            const y = 30; // 放置在顶部区域

            ctxPreview.strokeText(extraText, x, y);
            ctxPreview.fillText(extraText, x, y);
        }
    }

    // 切换当前激活的表情包模板
    function selectTemplate(key) {
        if (!templates[key]) return;
        
        activeTemplate = key;

        // 更新模板列表在 DOM 里的高亮样式
        document.querySelectorAll(".template-card").forEach(card => {
            if (card.dataset.key === key) {
                card.classList.add("border-purple-500", "scale-105", "shadow-purple-500/20");
                card.classList.remove("border-transparent");
            } else {
                card.classList.remove("border-purple-500", "scale-105", "shadow-purple-500/20");
                card.classList.add("border-transparent");
            }
        });

        // 重新渲染 Canvas
        generateMeme();
    }

    // 绑定 UI 交互事件
    function bindEvents() {
        // 开启摄像头按钮
        btnStart.addEventListener("click", () => {
            loadingOverlay.classList.remove("hidden");
            getCameras().then(() => {
                const selectedCam = cameraSelect.value;
                startCamera(selectedCam);
            });
            btnStart.classList.add("hidden");
            // 启用控制面板
            document.getElementById("control-panel").classList.remove("opacity-50", "pointer-events-none");
        });

        // 切换摄像头选择
        cameraSelect.addEventListener("change", () => {
            startCamera(cameraSelect.value);
        });

        // 下载表情包图片
        btnDownload.addEventListener("click", () => {
            const dataUrl = previewCanvas.toDataURL("image/png");
            const link = document.createElement("a");
            link.download = `gesture_meme_${activeTemplate}_${Date.now()}.png`;
            link.href = dataUrl;
            link.click();
        });

        // 复制表情包到系统剪贴板 (核心方便聊天功能)
        btnCopy.addEventListener("click", async () => {
            try {
                previewCanvas.toBlob(async (blob) => {
                    const item = new ClipboardItem({ "image/png": blob });
                    await navigator.clipboard.write([item]);
                    
                    // 显示复制成功动画反馈
                    const origText = btnCopy.innerHTML;
                    btnCopy.innerHTML = "<span>✅ 复制成功，快去聊天粘贴吧！</span>";
                    btnCopy.classList.add("bg-green-600/30", "border-green-500");
                    setTimeout(() => {
                        btnCopy.innerHTML = origText;
                        btnCopy.classList.remove("bg-green-600/30", "border-green-500");
                    }, 2000);
                }, "image/png");
            } catch (err) {
                console.error("复制失败", err);
                alert("浏览器复制限制，请尝试右键/长按图片保存，或使用下载按钮！");
            }
        });

        // 二创文字输入实时变化
        textInput.addEventListener("input", generateMeme);
        textColorInput.addEventListener("input", generateMeme);
        textSizeInput.addEventListener("input", generateMeme);

        // 模板点击手动切换（点击后会短暂暂停自动识别切换 3 秒，避免鼠标点击后手还在动又被切回去了）
        document.querySelectorAll(".template-card").forEach(card => {
            card.addEventListener("click", () => {
                isAutoSwitching = false;
                selectTemplate(card.dataset.key);
                
                // 3秒后重新启用自动识别切换
                setTimeout(() => {
                    isAutoSwitching = true;
                }, 3000);
            });
        });
    }

    // 启动监听
    bindEvents();
});
