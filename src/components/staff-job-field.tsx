"use client";
import { useState } from "react";
import { jobGroup, jobGroups } from "@/lib/staff-jobs";

export function StaffJobField({ initial = "" }: { initial?: string }) {
  const [title, setTitle] = useState(initial);
  const group = jobGroup(title);
  return <label>
    职能与岗位
    <select name="jobTitle" value={title} onChange={event => setTitle(event.target.value)}>
      <option value="">待分组</option>
      {jobGroups.map(group => <optgroup key={group.key} label={group.name}>
        {group.roles.map(role => <option key={role} value={role}>{group.name} · {role}</option>)}
      </optgroup>)}
    </select>
    {group && <small>工具参考 · {group.tools}</small>}
  </label>;
}
