/** Pure public-intake safety checks. No network, storage or side effects. */
export function papaIntakeDecision(input: Record<string, any>) {
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const name = typeof (input.first_name ?? input.firstName) === "string" ? (input.first_name ?? input.firstName).trim() : "";
  const phone = typeof input.phone === "string" ? input.phone.trim() : "";
  const consent = input.consent || {};
  const reply = consent.reply === true;
  const continuity = consent.continuity === true;
  const marketing = consent.marketing === true;
  const sms = input.sms_consent === true;
  if (String(input.website || "").trim()) return { ok: false as const, status: 400, error: "Unable to accept this request." };
  if (!name || name.length > 80 || email.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return {ok:false as const,status:400,error:"Please enter your name and a valid email."};
  if (!reply && !continuity && !marketing) return {ok:false as const,status:400,error:"Please confirm your permission to save this request."};
  if (phone && !sms) return {ok:false as const,status:400,error:"Remove the optional phone number or confirm SMS consent."};
  if (phone && (phone.replace(/\D/g, "").length < 7 || phone.replace(/\D/g, "").length > 15)) return {ok:false as const,status:400,error:"Please enter a valid optional phone number."};
  return {ok:true as const, email, name, phone, reply, continuity, marketing, sms, syncGhl: reply || marketing};
}
export function normalizeIntakePhone(phone: string) {
  const digits = phone.replace(/\D/g,"");
  return digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
}
export function hasConflictingPhone(phone: string, email: string, prior: {email:string|null;phone:string|null}[]) {
  const normalized = normalizeIntakePhone(phone);
  return !!normalized && prior.some(p => p.email && p.email.trim().toLowerCase() !== email && normalizeIntakePhone(p.phone || "") === normalized);
}
