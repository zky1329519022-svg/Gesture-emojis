/**
 * 手势检测算法模块 (GestureDetector)
 * 基于 MediaPipe Hands 的 21 个手部关键点 (Landmarks)
 */

class GestureDetector {
    constructor() {
        // 关键点常量定义
        this.WRIST = 0;
        
        this.THUMB_CMC = 1;
        this.THUMB_MCP = 2;
        this.THUMB_IP = 3;
        this.THUMB_TIP = 4;
        
        this.INDEX_MCP = 5;
        this.INDEX_PIP = 6;
        this.INDEX_DIP = 7;
        this.INDEX_TIP = 8;
        
        this.MIDDLE_MCP = 9;
        this.MIDDLE_PIP = 10;
        this.MIDDLE_DIP = 11;
        this.MIDDLE_TIP = 12;
        
        this.RING_MCP = 13;
        this.RING_PIP = 14;
        this.RING_DIP = 15;
        this.RING_TIP = 16;
        
        this.PINKY_MCP = 17;
        this.PINKY_PIP = 18;
        this.PINKY_DIP = 19;
        this.PINKY_TIP = 20;
    }

    /**
     * 计算两点间的欧氏距离
     */
    getDistance(p1, p2) {
        return Math.hypot(p1.x - p2.x, p1.y - p2.y);
    }

    /**
     * 判断普通手指（食指、中指、无名指、小指）是否伸直
     * 逻辑：指尖到指根(MCP)的距离明显大于第二关节(PIP)到指根(MCP)的距离
     */
    isFingerExtended(tip, pip, mcp) {
        const dTipMcp = this.getDistance(tip, mcp);
        const dPipMcp = this.getDistance(pip, mcp);
        return dTipMcp > dPipMcp * 1.25;
    }

    /**
     * 检测手势主入口
     * @param {Array} landmarks MediaPipe 返回 of 21 个关键点数组
     * @returns {Object} { name, label, emojiText, memeType }
     */
    detect(landmarks) {
        if (!landmarks || landmarks.length < 21) {
            return { name: "NONE", label: "未检测到手部", emojiText: "挥挥手！", memeType: "panda" };
        }

        const wrist = landmarks[this.WRIST];
        
        // 1. 获取四根手指的伸展状态
        const indexExtended = this.isFingerExtended(landmarks[this.INDEX_TIP], landmarks[this.INDEX_PIP], landmarks[this.INDEX_MCP]);
        const middleExtended = this.isFingerExtended(landmarks[this.MIDDLE_TIP], landmarks[this.MIDDLE_PIP], landmarks[this.MIDDLE_MCP]);
        const ringExtended = this.isFingerExtended(landmarks[this.RING_TIP], landmarks[this.RING_PIP], landmarks[this.RING_MCP]);
        const pinkyExtended = this.isFingerExtended(landmarks[this.PINKY_TIP], landmarks[this.PINKY_PIP], landmarks[this.PINKY_MCP]);

        // 2. 特殊判断大拇指伸展状态
        // 大拇指判定：大拇指尖到食指指根(INDEX_MCP)的距离，以及大拇指尖到手腕的距离
        const thumbTip = landmarks[this.THUMB_TIP];
        const thumbIP = landmarks[this.THUMB_IP];
        const thumbMCP = landmarks[this.THUMB_MCP];
        
        // 判断大拇指是否张开：大拇指尖到食指根的距离，如果大于一定比例，说明张开
        const dThumbIndexMcp = this.getDistance(thumbTip, landmarks[this.INDEX_MCP]);
        const dThumbIPIndexMcp = this.getDistance(thumbIP, landmarks[this.INDEX_MCP]);
        const thumbExtended = dThumbIndexMcp > dThumbIPIndexMcp * 1.1;

        // 3. 手势分类规则

        // ---- 点赞 (Thumbs Up) ----
        // 大拇指伸直（通常朝上），且其他四指弯曲
        if (thumbExtended && !indexExtended && !middleExtended && !ringExtended && !pinkyExtended) {
            if (thumbTip.y < thumbIP.y) {
                return { name: "THUMBS_UP", label: "点赞", emojiText: "给力！", memeType: "doge" };
            }
        }

        // ---- 剪刀手 / 耶 (Peace / Victory) ----
        // 食指和中指伸直，无名指和小指弯曲，大拇指通常内扣（弯曲）
        if (indexExtended && middleExtended && !ringExtended && !pinkyExtended) {
            return { name: "VICTORY", label: "剪刀手", emojiText: "耶！", memeType: "panda" };
        }

        // ---- OK 手势 (OK Sign) ----
        // 大拇指尖和食指尖距离极近（捏合），中指、无名指、小指伸直
        const dThumbIndex = this.getDistance(thumbTip, landmarks[this.INDEX_TIP]);
        if (dThumbIndex < 0.045 && middleExtended && ringExtended && pinkyExtended) {
            return { name: "OK", label: "OK", emojiText: "没问题", memeType: "panda" };
        }

        // ---- 韩式比心 (Finger Heart) ----
        // 大拇指和食指交叉捏合，且其他手指弯曲。
        if (dThumbIndex < 0.045 && !indexExtended && !middleExtended && !ringExtended && !pinkyExtended) {
            return { name: "FINGER_HEART", label: "比心", emojiText: "爱你哟", memeType: "pepe" };
        }

        // ---- 摇滚 (Rock / Spiderman) ----
        // 食指和小指伸直，中指和无名指弯曲
        if (indexExtended && !middleExtended && !ringExtended && pinkyExtended) {
            return { name: "ROCK", label: "摇滚", emojiText: "燥起来！", memeType: "doge" };
        }

        // ---- 拳头 (Fist) ----
        // 所有手指弯曲（包括大拇指）
        if (!thumbExtended && !indexExtended && !middleExtended && !ringExtended && !pinkyExtended) {
            return { name: "FIST", label: "拳头", emojiText: "奥利给！", memeType: "pepe" };
        }

        // ---- 张开手掌 (Open Hand / Five) ----
        // 五指全部伸直
        if (thumbExtended && indexExtended && middleExtended && ringExtended && pinkyExtended) {
            return { name: "OPEN_HAND", label: "张开手掌", emojiText: "拿来吧你", memeType: "panda" };
        }

        return { name: "UNKNOWN", label: "检测中", emojiText: "动起来！", memeType: "panda" };
    }
}

// 挂在 window 上，方便全局使用
window.GestureDetector = GestureDetector;
