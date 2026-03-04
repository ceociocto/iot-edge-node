const http = require('http');
const express = require('express');
const RED = require('node-red');

const app = express();

// 解析 JSON 格式请求体，改为仅对特定路由生效，避免影响 Node-RED 内部解析
// app.use(express.json()); // 已移除全局中间件

// 新增：模拟 IoT 设备提交数据的接口
app.post('/api/data', express.json(), async (req, res) => {
    const data = req.body;
    console.log("Edge [边缘端] 收到设备数据:", data);

    try {
        // 后续可以通过环境变量配置 Cloudflare 的线上 URL，目前默认转发到本地 localhost:3000
        const CLOUD_URL = process.env.CLOUD_URL || 'http://localhost:3000';

        const response = await fetch(`${CLOUD_URL}/api/telemetry`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        const result = await response.json();
        console.log("Edge [边缘端] 已将数据同传给 Cloud [云端]:", result);
        res.json({ success: true, message: '成功收到并转发到云端', cloudResult: result });
    } catch (err) {
        console.error("Edge 同传 Cloud 失败:", err.message);
        res.status(500).json({ success: false, error: err.message });
    }
});

const server = http.createServer(app);

const settings = {
    httpAdminRoot: "/",
    httpNodeRoot: "/",
    userDir: __dirname + "/data",
    flowFile: "flows.json",
    functionGlobalContext: {},
    editorTheme: {
        page: {
            title: "IoT Edge Gateway"
        },
        header: {
            title: "Edge Node"
        }
    }
};

RED.init(server, settings);
app.use(settings.httpAdminRoot, RED.httpAdmin);
app.use(settings.httpNodeRoot, RED.httpNode);

const port = process.env.PORT || 1880;
server.listen(port, () => {
    console.log(`Node-RED edge node successfully started on port ${port}`);
});
RED.start();
