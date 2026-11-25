# 真正 AI 对话模式（可选）

**默认无需此服务即可使用本地知识库。** 离线知识库已经支持自由输入问题、资料匹配、部分计算和有限的上下文追问，但不是大语言模型。想进行更灵活的自然语言问答，必须有联网的大模型服务和 API 费用。

1. 发布主网站到 GitHub Pages 等 HTTPS 地址，确认实际域名。例如 `https://someone.github.io/smartlife/`，则 `ALLOWED_ORIGINS` 必须填写 `https://someone.github.io`（仅源，不包括路径）。
2. 在 Cloudflare Workers 中创建 Worker；可以在此目录用 `npx wrangler deploy` 部署（需要 Cloudflare 账号及登录）。
3. 使用 `npx wrangler secret put OPENAI_API_KEY` 输入自己的 API key，**绝对不要放进 HTML、公开源码或二维码中**。申请、计费与模型权限以服务商实际政策为准。
4. `wrangler.toml` 里的 `ALLOWED_ORIGINS` 改成自己的网站来源。可把 `OPENAI_MODEL` 改为自己账号可用的模型。
5. **正式开放给居民前，务必在 Cloudflare 上启用速率限制、预算控制和滥用保护**。仅做 Origin / CORS 校验不能防止所有非浏览器请求；当前示例并不提供完整生产级滥用防护。
6. 获取 `https://xxxx.workers.dev/chat` 后，进入“问问小电团”→“开启真正的云端 AI 对话”，填写 Worker 地址并按“保存并启用”。仅填写地址，不填写 Key。
7. 云端不可用时，网页会明确提示并回退至本地知识库。联网模式下会把用户的问题和最近几轮聊天发送到所配置的 Worker 及其上游模型；应在科普活动中告知参与者，避免输入个人信息。

**注意：** ChatGPT Plus 与 OpenAI API 是不同的产品计费/权限，不会因为使用 ChatGPT 就自动获得可供网站使用的 API key。 详细了解可查看 https://platform.openai.com/docs/ 和 https://developers.cloudflare.com/workers/configuration/secrets/ 。
