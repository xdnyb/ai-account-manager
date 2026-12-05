export const jobGroups = [
  {
    "name": "内容",
    "key": "content",
    "color": "#ffd63e",
    "emoji": "✍️",
    "tools": "ChatGPT · 文案起草，Claude · 长稿校对",
    "roles": [
      "文案助理"
    ]
  },
  {
    "name": "制作",
    "key": "production",
    "color": "#ff9c87",
    "emoji": "🎬",
    "tools": "Seedance · 视频生成，MiniMax · 配音",
    "roles": [
      "视频剪辑助理",
      "视频剪辑",
      "拍摄 + AI 影像助理",
      "拍摄 + AI 影像",
      "初级设计师",
      "全栈设计师"
    ]
  },
  {
    "name": "运营",
    "key": "operation",
    "color": "#6bcce5",
    "emoji": "📣",
    "tools": "ChatGPT · 活动策划，DeepSeek · 反馈归类",
    "roles": [
      "运营助理",
      "运营"
    ]
  },
  {
    "name": "产品",
    "key": "product",
    "color": "#b6df68",
    "emoji": "🛠️",
    "tools": "Codex · 开发，DeepSeek · 模型接口测试",
    "roles": [
      "产品开发助理",
      "社区运营助理",
      "产品社区运营",
      "全栈开发"
    ]
  },
  {
    "name": "职能",
    "key": "functions",
    "color": "#f2c36c",
    "emoji": "📋",
    "tools": "ChatGPT · 文档整理，Claude · 流程梳理",
    "roles": [
      "初级IT支持",
      "财务助理",
      "财务",
      "商务助理",
      "商务",
      "人事助理",
      "行政助理"
    ]
  }
];

export function jobGroup(title: string) {
  return jobGroups.find(group => group.roles.includes(title));
}
