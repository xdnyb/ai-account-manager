export function staffReceipt(
  id: number,
  event: "created" | "departure" | "approved" | "returned",
) {
  return "/workspace?view=people&receipt=" + event + "-" + id + "#staff-" + id;
}
