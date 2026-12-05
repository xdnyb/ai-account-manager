export const adminViews = {
  overview: "工作台",
  inbox: "事务中心",
  accounts: "账号管理",
  people: "员工管理",
  devices: "设备管理",
  costs: "费用管理",
  tasks: "事务中心",
  settings: "操作日志与系统设置",
};
export const employeeViews = {
  overview: "工作台",
  inbox: "事务中心",
  accounts: "我的 AI 账号",
  devices: "我的设备",
  tasks: "事务中心",
  request: "申请账号或电脑",
};
export function getRegister() {
  return {
    columns: ["时间", "操作记录", "操作人"],
    rows: [
      ["12 月 01 日", "分配 Codex 团队账号", "管理员"],
      ["11 月 30 日", "登记 LT-018 设备", "管理员"],
    ],
  };
}
