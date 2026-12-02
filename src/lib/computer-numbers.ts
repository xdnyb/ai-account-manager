// Local trial inventory for the team's computer request workflow.
export const computerNumbers = Array.from(
  { length: 20 },
  (_, index) => "PC-" + String(index + 1).padStart(3, "0"),
);
