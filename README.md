# 考研错题本

给 2027 考研用的手机错题本。科目是数学二、889 物理化学、英语二，考试日按 2026 年 12 月 19–20 日计算。题目、照片和复习记录都留在这台浏览器里。想要讲解时，用你自己的 xAI 密钥去问 Grok。

# Kaoyan wrong-question notebook

A phone-first notebook for the 2027 graduate entrance exam: Math II, 889 physical chemistry, and English II. The exam dates used by the countdown are 19–20 December 2026. Questions, photos, and review history stay in this browser. Explanations are optional and use your own xAI API key.

下面的截图是手机宽度（390×844）、浅色主题。带「示例」标记的题是预置数据，不是真实错题；照片上写着「示例 · 不是真题」。

Screenshots below are a 390×844 phone, light theme. Anything badged 示例 is built-in sample data, not a real mistake. The sample photo says so on the image.

## 截图 / Screenshots

首页。今天有 2 道到期，英语那道排在 6 天后。

Home. Two cards are due today; the English one is scheduled six days out.

![首页：今日待复习 2 道，三道题都标着示例](docs/screenshots/home.png)

错题列表，可以按科目、知识点和进度筛选，也可以搜正文。

The list, with subject, topic, due-state, and text filters.

![错题列表，数学、物化和英语三道示例](docs/screenshots/list.png)

打开一道题。公式用 KaTeX 渲染。

A question. Formulas are rendered with KaTeX.

![极限题的题干和 1/2 的正确答案](docs/screenshots/detail.png)

同一道题的分步讲解和复习记录。这是随示例一起写好的讲解，不是当次 API 调用。

The same card’s step-by-step explanation and review history. This explanation ships with the sample; it was not a live API call.

![讲解里的极限公式和「还是错」的复习记录](docs/screenshots/detail-explain.png)

复习。先看题，再决定「懂了」或「还是错」。

Review. Read the question, then mark it understood or missed.

![复习页，底部是还是错和懂了](docs/screenshots/review.png)

记下新题。科目、知识点和题干。草稿里写了「示例」，并没有保存。

Adding a card. Subject, topic, and stem. The draft says it is a sample and was not saved.

![记下错题的表单](docs/screenshots/add.png)

照片会留在本地。识别按钮把图片发给 grok-4.7；这张图只是截图用的示例。

The photo stays on the device. “用 Grok 识别” sends it to grok-4.7. This picture is only a sample for the screenshot.

![带示例照片的添加页，有拍照、相册和用 Grok 识别](docs/screenshots/add-photo.png)

设置。模型默认 grok-4.7，推理强度默认「中」。密钥框是空的。

Settings. The model defaults to grok-4.7 and reasoning effort to medium. The key field is empty.

![设置页，模型选的是 grok-4.7](docs/screenshots/settings.png)

## 这是什么

化学工程专业本科生，把做错的题收进一个本子里，按遗忘曲线再看。主要在手机上用，也可以装到主屏幕，断网时仍能翻已经记下的题。

三门课：

- 数学二：极限、导数、积分、多元函数、二重积分、常微分方程、线性代数。不包含级数和概率。
- 889 物理化学：热力学第一、二定律，多组分，相平衡，化学平衡，电化学，动力学，表面与胶体。
- 英语二：词汇、阅读、新题型、完形、翻译、写作、长难句。

## 功能

1. **记错题。** 粘贴文字，或拍照、从相册选图。图片会压成较小的 JPG 再存进 IndexedDB。
2. **打标签。** 选科目和知识点，列表里有每科的默认知识点，也可以自己写。点「自动归类」时，如果填了密钥就问 Grok，失败或没密钥就用本地关键词。
3. **讲解。** 向 `https://api.x.ai/v1/responses` 要一段中文分步讲解，流式显示，公式用 KaTeX。请求带 `store: false`。有照片且模型是 grok-4.7 时，照片会一起送去。
4. **间隔复习。** SM-2。「懂了」记成质量 4，「还是错」记成质量 1。按自然日安排：第一次懂了是明天，第二次是 6 天后，之后用间隔乘以难度系数。还是错会把间隔打回 1 天，并且在当轮末尾最多再出现两次。每题有复习记录。
5. **搜索和筛选。** 科目、知识点、待复习 / 逾期 / 未到期，以及题干、笔记、讲解里的文字。
6. **备份。** IndexedDB 存数据和照片。设置里可以导出、导入 JSON。导入按编号合并，相同编号覆盖，不会删掉备份里没有的题。备份里没有密钥。
7. **手机和离线。** 中文界面，底部导航，可安装的 PWA。服务工作线程缓存应用外壳，断网仍能打开已经记下的题。问 Grok 需要网络。
8. **静态部署。** `npm run build` 得到 `dist/`。仓库里有 GitHub Actions，推到 `main` 后部署到 GitHub Pages。

## 本地运行

需要 Node.js 22。

```bash
npm install
npm run dev
```

浏览器打开终端里打印的本地地址。第一次是空的，首页可以「载入 3 道示例」。

```bash
npm test          # 间隔复习、导入导出、分类、备份
npm run lint
npm run build
npm run preview   # 看生产构建
```

## 部署到 GitHub Pages

1. 在仓库的 Settings → Pages → Build and deployment 里，把 Source 选成 **GitHub Actions**。
2. 把这个分支合并进 `main`。`.github/workflows/pages.yml` 会安装依赖、跑测试和 lint、构建，并发布。
3. 站点地址是 `https://<用户名>.github.io/kaoyan-cuotiben/`。工作流把 Vite 的 `base` 设成 `/<仓库名>/`，资源路径才是对的。
4. 如果这个仓库本身就是用户站或组织站（仓库名以 `.github.io` 结尾），在工作流里把 `BASE_PATH` 改成 `/`。

合并之前，Pages 不会更新。拉下代码的人也可以把 `dist/` 放到任何静态托管上；用项目子路径时，构建前设置同样的 `BASE_PATH`。

## xAI 密钥

1. 打开 [console.x.ai 的 API keys](https://console.x.ai/team/default/api-keys)，新建一把密钥。
2. 在应用的「设置」里粘贴。它只写在这台浏览器的 `localStorage`（键名 `kycb.apiKey`），不进错题库，也不进导出的 JSON。
3. 点「测试密钥」。这一步只请求 `GET /v1/models`，不生成讲解。
4. 之后「自动归类」「用 Grok 识别」「让 Grok 讲解」才会把题目文字，以及你点了识别或讲解时的照片，发到接口。

默认模型是 **`grok-4.7`**。2026-12-06 的 [模型页](https://docs.x.ai/developers/models) 把 Grok 4.7 作为对话的推荐模型；[模型卡](https://docs.x.ai/developers/models/grok-4.7) 写的模态是 `text, image → text`，所以同一模型既能讲解也能读照片。文档里的稳定名字就是 `grok-4.7`（另有别名 `grok-4.7-latest`）。这个模型不填推理强度时默认是 `high`，应用默认改发 `medium`，避免手机上干等，设置里可以改成低或高。

设置里还能选模型页上当时列出的文本模型：`grok-4.6`、`grok-4.5`、`grok-4.3`、`grok-4.20-0309-reasoning`、`grok-4.20-0309-non-reasoning`，或填一个自定义 ID。识图按钮只对 `grok-4.7` 和 `grok-4.7-` 开头的 ID 打开，因为模型卡里写明支持图片的是这一档。

调用的是现在文档推荐的 Responses API，兼容 OpenAI SDK 的用法：

- `POST https://api.x.ai/v1/responses`
- `stream: true`，边生成边显示。事件 `response.output_text.delta` 是正文，推理摘要不会写进讲解。
- `store: false`，不让这次回复留作后续续聊。
- 支持的模型会带 `reasoning: { effort: "low" | "medium" | "high" }`。
- 图片用 `input_image`，内容是压缩后的 data URL。

### 浏览器跨域

2026-12-06 从浏览器来源对 `https://api.x.ai/v1/responses` 和 `https://api.x.ai/v1/chat/completions` 做了预检。两边都返回 `Access-Control-Allow-Origin: *`、`Access-Control-Allow-Methods: *`、`Access-Control-Allow-Headers: *`。所以页面可以直接请求，不需要自建代理。

如果以后策略变了，或者网络访问不了 `x.ai`，可以在设置里改「接口地址」。只接受 `https`，以及本机的 `http://localhost` 或 `http://127.0.0.1`。改成别的地址后，密钥会发到那个地址，不再只发往 `api.x.ai`。一个只做转发的 Cloudflare Worker 可以是：

```js
export default {
  async fetch(request) {
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: cors() });
    }
    const incoming = new URL(request.url);
    const target = "https://api.x.ai" + incoming.pathname + incoming.search;
    const headers = new Headers(request.headers);
    headers.delete("host");
    const response = await fetch(target, { method: request.method, headers, body: request.body });
    const out = new Headers(response.headers);
    for (const [key, value] of Object.entries(cors())) out.set(key, value);
    return new Response(response.body, { status: response.status, headers: out });
  },
};

function cors() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "*",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  };
}
```

把应用里的接口地址设成这个 Worker 的 `https://<你的 worker>/v1`。这是你自己的转发，密钥会经过它。

## 隐私

- 错题、照片、复习记录在 IndexedDB，名字是 `kaoyan-cuotiben`。
- 密钥在 `localStorage`，导出和导入都不会带上它。备份如果含有 `apiKey` 字段，导入会直接拒绝。
- 没有账号，没有统计，仓库里也没有密钥。
- 只有你点识别、讲解或测试密钥时才会联网。默认目标是 `https://api.x.ai`。
- `store: false` 表示不要为了续聊保存这次回复。题目内容仍然会作为这一次请求送出去。xAI 自己的日志政策以他们的文档为准，这里不能代替那份说明。

## 局限

- 只有这一台浏览器里的数据。换手机靠导出 JSON，没有自动同步。
- SM-2 这里只用了两档（质量 4 和 1），并且按整天计算，不是几分钟后再看。
- 当轮复习里，一道题连续「还是错」超过两次就不会再塞回队尾，但日程上仍是明天。
- 讲解和识别会错，不能代替教材和真题解析。
- 文档写明能看图的是 grok-4.7。别的模型只根据文字讲解。
- HEIC 读不了，请先导出成 JPG 或 PNG。单张原图超过 15MB 会拒绝，通过的会压到长边 1600 像素。
- 离线只能用已经打开过的应用外壳和本地题目，不能离线问 Grok。
- 关键词归类只覆盖常见说法，判断不了时要手选。
- 示例讲解是写在程序里的，用来看版式。你自己的题要等你点讲解才会去请求。

## 技术栈

Vite、React、TypeScript。IndexedDB 用 `idb`。Markdown 用 `marked`，公式用 KaTeX，HTML 用 DOMPurify 再插入。PWA 用 `vite-plugin-pwa`。测试是 Vitest，覆盖 SM-2、当轮队列、导入导出、本地分类和接口错误文案。

---

## What it is

A chemical-engineering undergrad can file the questions they missed and see them again on a forgetting curve. The app is meant to be used on a phone, installed to the home screen, and still openable offline for cards that are already saved.

Subjects:

- Math II (数学二): limits, derivatives, integrals, multivariable calculus, double integrals, ordinary differential equations, linear algebra. Series and probability are outside this exam.
- 889 physical chemistry: the first and second laws, multicomponent systems, phase equilibrium, chemical equilibrium, electrochemistry, kinetics, surfaces and colloids.
- English II: vocabulary, reading, the new question type, cloze, translation, writing, long sentences.

## Features

1. **Capture a miss** by pasting text or by taking a photo / picking one from the library. Images are resized to a JPEG and stored in IndexedDB.
2. **Tag it** with a subject and a topic. Each subject has a default topic list, and a custom topic is allowed. Auto-classify calls Grok when a key is saved, and falls back to local keywords otherwise.
3. **Ask for an explanation** from `https://api.x.ai/v1/responses`. The reply streams, and math renders with KaTeX. Requests send `store: false`. A photo is included when the selected model is grok-4.7.
4. **Review on a curve.** This is SM-2. “懂了” is quality 4 and “还是错” is quality 1. Scheduling is by calendar day: the first success is tomorrow, the second is six days later, and later intervals are the previous interval times the ease factor. A miss resets the interval to one day and can reappear at most twice more in the current sitting. Each card keeps its review history.
5. **Search and filter** by subject, topic, due / overdue / later, and text in the stem, notes, and explanation.
6. **Back up.** IndexedDB holds the cards and photos. Settings exports and imports JSON. Import merges by id and will not delete local cards that are absent from the file. The file has no API key.
7. **Phone and offline.** The UI is Chinese, with a bottom nav and an installable PWA. A service worker caches the app shell, so saved cards open without a network. Calling Grok does not.
8. **Static hosting.** `npm run build` writes `dist/`. GitHub Actions deploys that directory to GitHub Pages on pushes to `main`.

## Run locally

Node.js 22.

```bash
npm install
npm run dev
```

Open the URL Vite prints. The notebook starts empty; the home screen can load three sample cards.

```bash
npm test
npm run lint
npm run build
npm run preview
```

## Deploy on GitHub Pages

1. In the repository, open Settings → Pages → Build and deployment, and set Source to **GitHub Actions**.
2. Merge this branch into `main`. `.github/workflows/pages.yml` installs dependencies, runs tests and lint, builds, and deploys.
3. The site will be `https://<user>.github.io/kaoyan-cuotiben/`. The workflow sets Vite `base` to `/<repository>/` so asset URLs resolve.
4. If the repository is a user or organization site (its name ends in `.github.io`), change `BASE_PATH` in the workflow to `/`.

Pages does not update until the workflow runs on `main`. You can also upload `dist/` to any static host. For a project subpath, set the same `BASE_PATH` before building.

## xAI API key

1. Create a key at [console.x.ai API keys](https://console.x.ai/team/default/api-keys).
2. Paste it in Settings. It is stored only in this browser’s `localStorage` under `kycb.apiKey`. It is not part of the notebook database and not part of an export.
3. Use “测试密钥”. That calls `GET /v1/models` and does not generate an explanation.
4. Auto-classify, photo transcription, and explanations are the only actions that send question text. A photo is sent only when you tap transcribe or explain.

The default model is **`grok-4.7`**. On 6 December 2026 the [models page](https://docs.x.ai/developers/models) recommends Grok 4.7 for chat, and the [model card](https://docs.x.ai/developers/models/grok-4.7) lists modalities `text, image → text`, so one model covers explanations and photos. The documented stable id is `grok-4.7` (there is also an alias `grok-4.7-latest`). If `reasoning.effort` is omitted, grok-4.7 defaults to `high`. This app sends `medium` unless you change it, so a phone does not wait as long. Low and high are in Settings.

The selector also lists the other text models on that models page at the time of writing: `grok-4.6`, `grok-4.5`, `grok-4.3`, `grok-4.20-0309-reasoning`, and `grok-4.20-0309-non-reasoning`. A custom id is allowed. Photo transcription is offered only for `grok-4.7` and ids that start with `grok-4.7-`, because that is the card whose image input is documented here.

The client uses the Responses API, which the current docs prefer and which the OpenAI SDK speaks:

- `POST https://api.x.ai/v1/responses`
- `stream: true`. `response.output_text.delta` is the answer. Reasoning-summary deltas are not saved into the explanation.
- `store: false`, so the response is not kept for a follow-up turn.
- Models that support it receive `reasoning: { effort: "low" | "medium" | "high" }`.
- Images are `input_image` parts with a compressed data URL.

### Browser CORS

On 6 December 2026, preflight requests from a browser origin to `https://api.x.ai/v1/responses` and `https://api.x.ai/v1/chat/completions` both returned `Access-Control-Allow-Origin: *`, `Access-Control-Allow-Methods: *`, and `Access-Control-Allow-Headers: *`. The page can call the API directly. A proxy is not required.

If that policy changes, or the network cannot reach `x.ai`, Settings can point the base URL somewhere else. Only `https` URLs are accepted, plus `http://localhost` and `http://127.0.0.1`. A custom base URL receives the key; it is no longer sent only to `api.x.ai`. A pass-through Cloudflare Worker is in the Chinese section above. Point the app at `https://<your-worker>/v1`. The key then transits that worker, which you operate.

## Privacy

- Cards, photos, and review history live in an IndexedDB database named `kaoyan-cuotiben`.
- The key lives in `localStorage`. Export does not include it. Import rejects a file that contains an `apiKey` field.
- There is no account and no analytics. The repository contains no secrets.
- The app contacts the network only when you transcribe, explain, or test the key. The default host is `https://api.x.ai`.
- `store: false` asks xAI not to retain the response for continuation. The question is still sent as that request. xAI’s own retention policy is whatever their docs say; this note does not replace it.

## Limitations

- Data lives in one browser. Moving phones means exporting JSON. There is no sync.
- SM-2 is mapped to two grades (quality 4 and 1) and to whole days, not to a review a few minutes later.
- After two misses in one sitting, the card leaves the session queue. It is still due tomorrow.
- Explanations and transcriptions can be wrong. They do not replace a textbook or an official solution.
- Documented image input here is grok-4.7. Other selectable models are explained from text only.
- HEIC is rejected. Export a JPEG or PNG first. Files over 15MB are rejected; accepted images are resized so the long edge is 1600 pixels.
- Offline mode is the app shell plus cards already saved. Grok needs a network.
- Keyword classification only knows common phrases. When it is unsure, pick the topic yourself.
- The sample explanations are written into the app so the layout can be seen without a key. Your own cards are sent only after you tap explain.

## Stack

Vite, React, and TypeScript. IndexedDB through `idb`. Markdown through `marked`, math through KaTeX, and HTML through DOMPurify before it is inserted. The PWA is `vite-plugin-pwa`. Vitest covers SM-2, the in-session queue, import/export, local classification, and API error text.
