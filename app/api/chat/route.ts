import Anthropic from "@anthropic-ai/sdk";
import { LOCALITIES } from "@/data/localities";
import { getUser } from "@/lib/auth";
import { CLAUDE_MODEL, FALLBACK_BETA, claude } from "@/lib/ai";
import { applyPatch, buildQuestions, completeness, emptyForm, FESTIVALS, HOBBIES, LANGUAGES, OPT, ProfilePatch, type FormState } from "@/lib/profile/schema";

type ChatMsg = { role: "user" | "assistant"; content: string };
interface Body {
  messages: ChatMsg[];
  profile: FormState;
  asked?: string[];
}

const enumOf = (o: readonly (readonly [string, string])[]) => ({ type: ["string", "null"], enum: [...o.map((x) => x[0]), null] });
const nullable = (type: string, extra: Record<string, unknown> = {}) => ({ type: [type, "null"], ...extra });
const strArr = (items?: string[]) => ({ type: ["array", "null"], items: items ? { type: "string", enum: items } : { type: "string" } });

const PROPS: Record<string, unknown> = {
  gender: enumOf(OPT.gender),
  age: nullable("integer"),
  occupation: enumOf(OPT.occupation),
  company_or_college: nullable("string"),
  work_mode: enumOf(OPT.work_mode),
  diet: enumOf(OPT.diet),
  cooking: enumOf(OPT.cooking),
  smoking: enumOf(OPT.smoking),
  drinking: enumOf(OPT.drinking),
  sleep: enumOf(OPT.sleep),
  cleanliness: nullable("integer", { description: "1 (relaxed) to 5 (spotless)" }),
  guests: enumOf(OPT.guests),
  noise: nullable("integer", { description: "noise tolerance 1-5" }),
  social: nullable("integer", { description: "1 introvert - 5 extrovert" }),
  pets: enumOf(OPT.pets),
  fitness: enumOf(OPT.fitness),
  wfh_needs_quiet: nullable("boolean"),
  room_type: enumOf(OPT.room_type),
  furnishing: enumOf(OPT.furnishing),
  languages: strArr(LANGUAGES),
  hobbies: strArr(HOBBIES),
  festivals: strArr(FESTIVALS),
  prayer_space: nullable("boolean"),
  commute_locality: { type: ["string", "null"], enum: [...LOCALITIES.map((l) => l.slug), null], description: "locality slug of their office/college" },
  budget_min: nullable("integer", { description: "monthly rent share in INR" }),
  budget_max: nullable("integer", { description: "monthly rent share in INR" }),
  preferred_localities: { type: ["array", "null"], items: { type: "string", enum: LOCALITIES.map((l) => l.slug) } },
  move_in_date: nullable("string", { description: "YYYY-MM-DD" }),
  flatmate_gender: enumOf(OPT.flatmate_gender),
  no_smokers: nullable("boolean"),
  no_pets: nullable("boolean"),
  veg_kitchen: nullable("boolean"),
  no_drinking: nullable("boolean"),
  women_only: nullable("boolean"),
  looking_for_flatmate: nullable("boolean"),
  bio: nullable("string"),
};

const TOOL: Anthropic.Beta.BetaTool = {
  name: "update_profile",
  description:
    "Save facts the user has just told you into their Every Space lifestyle profile. Call it whenever the user shares any preference. Set every field you did not learn in this turn to null — null means 'leave unchanged'.",
  strict: true,
  input_schema: { type: "object", properties: PROPS, required: Object.keys(PROPS), additionalProperties: false } as Anthropic.Beta.BetaTool.InputSchema,
};

function systemPrompt(profile: FormState) {
  const today = new Date().toISOString().slice(0, 10);
  return `You are the Every Space concierge — a warm, concise, Bangalore-savvy assistant helping someone build their home & flatmate profile on Every Space (a verified, broker-free rental platform in Bengaluru).
Today is ${today}.

How to behave:
- Ask one or two short questions per turn; keep replies under 60 words. Friendly, a little playful, never pushy.
- Everything is optional — say so if someone hesitates. Never ask about caste or religion; if offered, don't record it. Festivals, prayer-space needs, diet and languages are fine if the user volunteers them.
- Whenever the user shares any preference, call update_profile with what you learned (nulls for everything else). Map Bangalore area names to locality slugs, budgets to monthly INR, relative dates to YYYY-MM-DD.
- Prioritise what's still missing from the profile below. When the profile looks complete (80%+), tell them they can now swipe on flatmates or search homes.

Current profile (JSON): ${JSON.stringify({ ...profile.traits, ...profile.dealbreakers, budget_min: profile.budget_min, budget_max: profile.budget_max, preferred_localities: profile.preferred_localities, move_in_date: profile.move_in_date, bio: profile.bio, completeness: completeness(profile) })}`;
}

async function claudeTurn(client: Anthropic, body: Body) {
  const messages: Anthropic.Beta.BetaMessageParam[] = body.messages.slice(-16).map((m) => ({ role: m.role, content: m.content }));
  if (!messages.length || messages[0]!.role !== "user") messages.unshift({ role: "user", content: "Hi! Help me set up my profile." });
  let patch: ProfilePatch = {};
  let reply = "";
  for (let i = 0; i < 3; i++) {
    const res = await client.beta.messages.create({
      betas: [FALLBACK_BETA],
      fallbacks: "default",
      model: CLAUDE_MODEL,
      max_tokens: 2048,
      output_config: { effort: "low" },
      system: systemPrompt(applyPatch(body.profile, patch).state),
      tools: [TOOL],
      tool_choice: { type: "auto" },
      messages,
    });
    if (res.stop_reason === "refusal") return { reply: "Let's keep things to your home preferences — what area of Bangalore are you looking at?", patch };
    const text = res.content.filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text").map((b) => b.text).join("\n").trim();
    if (text) reply = text;
    if (res.stop_reason !== "tool_use") break;
    messages.push({ role: "assistant", content: res.content });
    const results: Anthropic.Beta.BetaToolResultBlockParam[] = [];
    for (const block of res.content) {
      if (block.type !== "tool_use") continue;
      const raw = Object.fromEntries(Object.entries((block.input ?? {}) as Record<string, unknown>).filter(([, v]) => v !== null && v !== undefined));
      const parsed = ProfilePatch.safeParse(raw);
      if (parsed.success) {
        patch = { ...patch, ...parsed.data };
        results.push({ type: "tool_result", tool_use_id: block.id, content: "Saved." });
      } else {
        results.push({ type: "tool_result", tool_use_id: block.id, is_error: true, content: `Invalid fields: ${parsed.error.issues.map((x) => x.path.join(".")).join(", ")}` });
      }
    }
    messages.push({ role: "user", content: results });
  }
  return { reply: reply || "Got it! Anything else you'd like flatmates to know?", patch };
}

function scriptedTurn(body: Body) {
  const questions = buildQuestions(LOCALITIES);
  const asked = [...(body.asked ?? [])];
  let state = body.profile ?? emptyForm();
  let patch: ProfilePatch = {};
  const lastUser = [...body.messages].reverse().find((m) => m.role === "user");
  const prevQ = questions.find((q) => q.id === asked.at(-1));
  let ack = "";
  if (prevQ && lastUser && !/^skip$/i.test(lastUser.content.trim())) {
    const parsed = prevQ.parse(lastUser.content);
    const clean = parsed ? Object.fromEntries(Object.entries(parsed).filter(([, v]) => v !== null && v !== undefined)) : {};
    const ok = ProfilePatch.safeParse(clean);
    if (ok.success && Object.keys(ok.data).length) {
      patch = ok.data;
      state = applyPatch(state, patch).state;
      ack = ["Noted ✓", "Got it!", "Perfect.", "Lovely.", "Done ✓"][asked.length % 5]!;
    } else ack = "No worries, I'll leave that blank.";
  }
  const next = questions.find((q) => !asked.includes(q.id) && !q.done(state));
  if (!next) {
    return { reply: `${ack} That's everything — your profile is ${completeness(state)}% complete. You can now swipe on flatmates or search homes that fit you.`, patch, asked, chips: [], done: true };
  }
  asked.push(next.id);
  const intro = asked.length === 1 ? "Hi! I'm your Every Space concierge. A few quick questions and I'll fill your profile for you — skip anything you like. " : ack ? `${ack} ` : "";
  return { reply: intro + next.ask, patch, asked, chips: [...new Set([...next.chips, "Skip"])], done: false };
}

export async function POST(req: Request) {
  if (!(await getUser())) return Response.json({ error: "Please log in." }, { status: 401 });
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return Response.json({ error: "Bad request" }, { status: 400 });
  }
  body.messages = (body.messages ?? []).filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string").map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));
  body.profile = body.profile ?? emptyForm();

  const client = claude();
  if (client && !(body.asked && body.asked.length)) {
    try {
      const { reply, patch } = await claudeTurn(client, body);
      return Response.json({ reply, patch, offline: false });
    } catch (e) {
      if (e instanceof Anthropic.APIError) console.error("chat: Claude API error", e.status, e.message);
      else console.error("chat:", e);
      // fall through to offline mode
    }
  }
  return Response.json({ ...scriptedTurn(body), offline: true });
}
