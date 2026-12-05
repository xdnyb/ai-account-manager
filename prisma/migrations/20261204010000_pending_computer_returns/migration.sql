INSERT INTO Handoff(kind,assetId,title,account,employeeId,state,createdBy)
SELECT 'computerReturn', r.id, '归还电脑 · ' || coalesce(r.deviceTag,'公司电脑'), coalesce(r.deviceTag,'公司电脑'), r.employeeId,'待审核','系统'
FROM ToolRequest r JOIN Employee e ON r.employeeId=e.id
WHERE r.kind='computer' AND r.state='已发放' AND e.employment='离职交接中'
AND NOT EXISTS (SELECT 1 FROM Handoff h WHERE h.kind='computerReturn' AND h.assetId=r.id);
