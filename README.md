# 🎭 手势动作表情包检索器 (Gesture Emojis Retrieval)

这是一个好玩、现代且极其流畅的纯前端 Web 应用，能够通过摄像头实时捕捉用户的手势动作，自动识别并在界面上检索匹配出对应的热门网络表情包（如经典的 **熊猫头**、**神烦狗 Doge** 和 **悲伤蛙 Pepe**），提供一键复制与下载功能，方便聊天使用。

*   **✨ 实时演示 (Live Demo)**: *(部署到 Cloudflare Pages 后的域名)*
*   **🤖 技术驱动**: MediaPipe Hands + HTML5 Canvas + Vanilla JS

---

## 🌟 核心特色与功能

1.  **🚀 高精度动作捕捉**：
    *   利用 Google 的 **MediaPipe Hands** 实时追踪手部 21 个 3D 关键点。
    *   在摄像头画面中实时绘制科技感十足的彩色发光手部骨骼连线。
2.  **🤪 动作匹配表情包**：
    *   **点赞 (Thumbs Up) 👍** -> 自动切换为 **Doge 点赞表情包** (“给力！”)。
    *   **剪刀手 (Peace/Victory) ✌️** -> 自动切换为 **经典熊猫头表情包** (“耶！”)。
    *   **比心 (Finger Heart) 🫰** -> 自动切换为 **悲伤蛙比心表情包** (“爱你哟”)。
    *   **OK手势 (OK) 👌** -> 自动切换为 **熊猫头 OK 表情包** (“没问题”)。
    *   **摇滚 (Rock) 🤘** -> 自动切换为 **Doge 摇滚表情包** (“燥起来！”)。
    *   **拳头 (Fist) ✊** -> 自动切换为 **悲伤蛙握拳表情包** (“奥利给！”)。
    *   **张开手 (Open Hand) 🖐️** -> 自动切换为 **熊猫头摊手表情包** (“拿来吧你”)。
3.  **✏️ 自定义二次创作 (弹幕)**：
    *   允许用户在表情包顶部以弹幕形式添加自定义文字配文，自动渲染字体大小和边框，提供二创乐趣。
4.  **💾 一键快速复制与分享**：
    *   支持一键下载 500x500 标准尺寸的 PNG 表情包图片。
    *   支持**一键复制到剪贴板**，生成完毕即可直接在微信、QQ、钉钉或 Slack 等聊天软件中粘贴发送，极速开启斗图！

---

## 🛠️ 技术栈与依赖说明

该项目为**纯静态 SPA 应用**，零后台服务器依赖，所有手势计算与图像呈现均在本地浏览器安全完成。

*   **核心逻辑**: `app.js`（视频流捕获、Canvas 图像融合与二创文字绘制）
*   **手势检测**: `gesture.js`（基于 21 关键点相对几何位置的手势判定类）
*   **前端样式**: `style.css`（暗黑赛博霓虹风、毛玻璃拟物化设计）
*   **MediaPipe SDK**: 通过 CDN 动态引入 `https://cdn.jsdelivr.net/npm/@mediapipe/hands/`
*   **字体**: Google Fonts (Outfit & Noto Sans SC)

---

## 💻 本地运行指南

1.  **克隆仓库**：
    ```bash
    git clone https://github.com/zky1329519022-svg/Gesture-emojis.git
    cd Gesture-emojis
    ```
2.  **启动本地服务**：
    由于 MediaPipe 运行和摄像头访问需要安全上下文（HTTPS 或 Localhost），请通过简单的本地 Web 服务器打开页面，例如使用 VS Code 的 `Live Server` 插件，或者通过 Python/Node.js：
    *   **Python 3**: `python -m http.server 8000`
    *   **Node.js (http-server)**: `npx http-server -p 8000`
3.  **访问页面**：
    打开浏览器访问 `http://localhost:8000`，允许摄像头权限，即可开始体验。

---

## ☁️ Cloudflare Pages 部署教程

本项目非常适合通过 **Cloudflare Pages** 进行全球静态托管部署。部署流程如下：

1.  **登录 Cloudflare 控制台**：
    访问并登录 [Cloudflare Dashboard](https://dash.cloudflare.com/)。
2.  **创建 Pages 项目**：
    *   依次点击 **Workers & Pages** -> **Create application** -> **Pages** -> **Connect to Git**。
    *   绑定您的 GitHub 账号，并选择本仓库 `zky1329519022-svg/Gesture-emojis`。
3.  **配置构建设置**：
    *   **Project name**: 自定义项目名称（如 `gesture-emojis`）。
    *   **Production branch**: 选择 `main`（或您的默认分支）。
    *   **Framework preset**: 选择 **`None`**（由于是纯静态单页，无需任何构建步骤）。
    *   **Build command**: 留空（不填）。
    *   **Build output directory**: 填写项目根目录，如果直接在根目录则填写 **`/`** 或留空。
4.  **保存并部署**：
    点击 **Save and Deploy**，Cloudflare 将在 1 分钟内克隆代码、分配唯一的 `*.pages.dev` 免费二级域名并发布至全球 CDN 节点。
5.  **后续更新**：
    每当您向 GitHub 提交新的 commit，Cloudflare Pages 将会自动触发构建与热部署，无需手动干预。

---

## 📜 开源协议

本项目采用 [MIT License](LICENSE) 许可。欢迎在日常聊天中用来制作属于自己的搞笑表情包！
