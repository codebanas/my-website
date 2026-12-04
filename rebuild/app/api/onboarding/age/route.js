function getBirthDateError(values) {
  if (values.some(value => typeof value !== "string" || !value)) return "Enter your full date of birth.";
  const [month, day, year] = values.map(Number);
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  if (!values.every(value => /^\d+$/.test(value)) || values[2].length !== 4 || year < 1 ||
      date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return "Enter a valid date of birth.";
  }
  const today = new Date();
  const age = today.getUTCFullYear() - year -
    Number((today.getUTCMonth() + 1) * 100 + today.getUTCDate() < month * 100 + day);
  if (age < 0) return "Enter a date of birth in the past.";
  return age < 18 ? "You must be 18 or older to continue." : "";
}

export async function POST(request) {
  const body = await request.json().catch(() => null);
  const error = getBirthDateError([body?.month, body?.day, body?.year]);

  if (error) return Response.json({ error }, { status: 422 });
  return Response.json({ eligible: true });
}
