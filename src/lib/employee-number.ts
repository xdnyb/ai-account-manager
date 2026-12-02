export function employeeNumber(id: number) {
  return "E" + String(id).padStart(4, "0");
}

export function employeeId(value: string) {
  if (!/^E\d{4,10}$/i.test(value)) return null;
  const id = Number(value.slice(1));
  return id > 0 &&
    id <= 2147483647 &&
    employeeNumber(id) === value.toUpperCase()
    ? id
    : null;
}
