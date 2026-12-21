export function getBirthDateError(values) {
  if (values.some(value => typeof value !== "string" || !value)) return "ageFull";
  const [month, day, year] = values.map(Number);
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  if (!values.every(value => /^\d+$/.test(value)) || values[2].length !== 4 || year < 1 ||
      date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return "ageValid";
  }
  const today = new Date();
  const age = today.getUTCFullYear() - year -
    Number((today.getUTCMonth() + 1) * 100 + today.getUTCDate() < month * 100 + day);
  if (age < 0) return "agePast";
  return age < 18 ? "ageMinimum" : "";
}

