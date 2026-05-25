# Disease API

这个服务用于在本仓库内提供病虫害识别后端接口（Flask），供 Next.js 前端调用。

## 接口

- `GET /health`
- `POST /predict`：通用作物病害识别（简版，仅类别）
- `POST /submit`：通用作物病害识别（带说明/用药信息）
- `POST /submit_ai`：基于高精度 AI (Gemini) 的全能识别引擎（推荐）
- `POST /submit_paddy`：水稻病害识别（预测 + 详情）
- `POST /submit_sugarcane`：甘蔗病害识别（预测 + 详情）

## 请求格式

两种都支持：

1. `multipart/form-data`
   - 文件字段名：`image`（兼容 `file`）
2. `application/json`
   - `{ "image": "data:image/jpeg;base64,...", "engine": "..." }`（`engine` 可选）

## 本地运行

在本目录执行：

```powershell
start-disease-api.cmd
```

默认监听 `http://127.0.0.1:5005`。

## 环境变量

在 `packages/disease-api` 目录下创建 `.env` 文件：

```env
GEMINI_API_KEY=你的_GEMINI_API_密钥
```

若未设置，`/submit_ai` 接口将报错。
