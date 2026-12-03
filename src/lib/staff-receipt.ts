import { employeeNumber } from "./employee-number";
export function staffReceipt(
  id: number,
  event: "created" | "departure" | "approved" | "returned",
) {
  return (
    "/workspace?view=people&id=" +
    employeeNumber(id) +
    "&receipt=" +
    event +
    "-" +
    id
  );
}
