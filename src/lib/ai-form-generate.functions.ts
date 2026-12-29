import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isProfileField } from "@/lib/form-profile-fields";

/* ============================================================
   Generate a medical form schema from an uploaded photo or PDF
   (or from free-text notes). Returns { name, description, schema }
   in the same shape the medical-forms builder uses.
   ============================================================ */

const GATEWAY_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";
const MODEL = "google/gemini-3-flash-preview";

const SYSTEM_PROMPT = `You convert medical / consultation / intake forms into a structured JSON schema for a UK aesthetics clinic builder.

Return ONLY raw JSON (no markdown fences) with this exact shape:
{
  "name": string,                 // short form title, e.g. "Botox Consultation"
  "description": string,          // one line summary (<= 140 chars)
  "schema": {
    "steps": [
      {
        "title": string,          // step title
        "elements": [ Element ]
      }
    ]
  }
}

Element is one of:
- { "type": "heading",   "text": string, "level": 1|2|3 }
- { "type": "paragraph", "text": string }
- { "type": "info",      "text": string, "variant": "info"|"warning"|"success" }
- { "type": "field",     "label": string, "fieldType": "text"|"email"|"tel"|"number"|"date"|"textarea", "required"?: boolean, "placeholder"?: string, "helpText"?: string, "profileField"?: "full_name"|"first_name"|"last_name"|"dob"|"phone"|"email"|"address"|"address_line1"|"address_line2"|"city"|"county"|"postcode" }
- { "type": "select",    "label": string, "options": string[], "required"?: boolean }
- { "type": "radio",     "label": string, "options": string[], "required"?: boolean }
- { "type": "checkbox_group", "label": string, "options": string[], "required"?: boolean }
- { "type": "checkbox",  "label": string, "required"?: boolean }
- { "type": "rating",    "label": string, "max": number }
- { "type": "signature", "label": string, "required"?: boolean }
- { "type": "separator" }
- { "type": "space" }

RULES
- The practitioner's written instructions are the brief and ALWAYS take priority. Include every section, question, warning, answer option and piece of wording they ask for, in the order they give, and leave out anything they say to exclude. Where they give exact wording, use it word for word.
- When a source form is attached, preserve its wording as closely as possible, then apply the written instructions on top.
- When there is no source form, write a complete, clinically sensible form for a UK aesthetics clinic covering the purpose described: the relevant medical history, medications, allergies, contraindications and risk screening for that treatment, in plain patient-friendly language.
- Group logically (About You, Medical History, Consent, Signature) unless the instructions name their own sections.
- Yes/No questions -> "radio" with ["Yes","No"]. Multi-select -> "checkbox_group".
- Long free-text answers -> "field" with fieldType "textarea".
- Every question a patient must answer -> required: true.
- When a "field" asks for the PATIENT'S OWN name, date of birth, phone number, email, address or postcode, set "profileField" to the matching value so the answer reaches their patient record ("address" for a whole address in one box; date of birth uses fieldType "date"). Never set it on questions about anyone else (GP, next of kin, emergency contact, the clinic).
- If the source ends with a signature line, add a "signature" element.
- Do NOT add questions unrelated to the form's purpose. Do NOT include ids (the app assigns them).
- Output ONLY the JSON object.

PLAIN-ENGLISH WORDING (CRITICAL — applies to every user-visible string: "name", "description", step "title", element "text", "label", "placeholder", "helpText", "options"):
- Write everything as natural, plain English sentences a patient would read. Never as code.
- NO snake_case, camelCase, kebab-case, ALL_CAPS_CONSTANTS, or programmer-style identifiers. "full_name" -> "Full name". "dob" -> "Date of birth". "gpName" -> "GP name".
- NO code fences, backticks, angle brackets, curly/square brackets, JSON, HTML tags, markdown syntax, or template placeholders like {{name}} or \${x}.
- NO field keys, variable names, type annotations, or references to "field", "input", "schema", "JSON" in visible text.
- Use sentence case for labels and titles. Use normal punctuation and spaces. Options like "Yes"/"No" stay natural words, never "yes_no" or "Y/N".
- Placeholders and help text must be short, friendly sentences ("e.g. 07123 456789"), not code samples.`;


type Element = Record<string, unknown>;
type Step = { title: string; elements: Element[] };

const ALLOWED_TYPES = new Set([
  "heading","paragraph","info","field","select","radio","checkbox_group",
  "checkbox","rating","signature","separator","space",
]);

function nid() { return Math.random().toString(36).slice(2, 9); }

function decodeEntities(s: string) {
  const named: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
  return s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, entity) => {
    const key = String(entity).toLowerCase();
    if (key.startsWith("#x")) {
      const code = Number.parseInt(key.slice(2), 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : match;
    }
    if (key.startsWith("#")) {
      const code = Number.parseInt(key.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : match;
    }
    return named[key] ?? match;
  });
}

function visibleText(value: string) {
  return decodeEntities(value)
    .replace(/<\s*br\s*\/?\s*>/gi, "\n")
    .replace(/<\/\s*(p|div|h[1-6]|li|ul|ol|section|article)\s*>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/[`{}\[\]<>]/g, "")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanVisibleStrings(el: Element): Element {
  const out: Element = { ...el };
  for (const key of ["text", "label", "placeholder", "helpText"] as const) {
    if (typeof out[key] === "string") out[key] = visibleText(out[key] as string);
  }
  if (Array.isArray(out.options)) {
    out.options = out.options
      .filter((option): option is string => typeof option === "string" && option.trim().length > 0)
      .map(visibleText)
      .filter(Boolean);
  }
  return out;
}

function sanitize(raw: any): { name: string; description: string; schema: { steps: any[] } } {
  const name = typeof raw?.name === "string" && raw.name.trim() ? visibleText(raw.name).slice(0, 120) : "AI generated form";
  const description = typeof raw?.description === "string" ? visibleText(raw.description).slice(0, 200) : "";
  const inSteps: Step[] = Array.isArray(raw?.schema?.steps) ? raw.schema.steps : [];
  const steps: Array<{ id: string; title: string; elements: any[] }> = inSteps.map((s, i) => {
    const title = typeof s?.title === "string" && s.title.trim() ? visibleText(s.title) : `Step ${i + 1}`;
    const elements = (Array.isArray(s?.elements) ? s.elements : [])
      .filter((el: any) => el && typeof el === "object" && ALLOWED_TYPES.has(el.type))
      .map((el: any) => {
        const { profileField, ...rest } = cleanVisibleStrings(el);
        // Only a known patient detail, and only on a typed-answer question, is kept.
        return el.type === "field" && isProfileField(profileField)
          ? { ...rest, profileField, id: nid() }
          : { ...rest, id: nid() };
      });
    return { id: nid(), title, elements };
  }).filter((s) => s.elements.length > 0);
  if (steps.length === 0) {
    steps.push({ id: nid(), title: "About You", elements: [
      { id: nid(), type: "paragraph", text: "AI could not extract fields from this source." },
    ] });
  }
  // Always guarantee a signature field so patients can sign the form
  const hasSignature = steps.some((s) => (s.elements as any[]).some((el) => el?.type === "signature"));
  if (!hasSignature) {
    steps.push({
      id: nid(),
      title: "Signature",
      elements: [
        { id: nid(), type: "paragraph", text: "By signing below, I confirm the information above is accurate to the best of my knowledge." },
        { id: nid(), type: "signature", label: "Patient signature", required: true },
      ],
    });
  }
  return { name, description, schema: { steps } };
}

const MAX_INSTRUCTION_CHARS = 8000;

/** The earlier draft as compact JSON without the app's ids, for the model to revise. */
function draftForPrompt(prev: { name?: string; description?: string; schema?: unknown }): string {
  const steps = Array.isArray((prev.schema as { steps?: unknown } | undefined)?.steps)
    ? ((prev.schema as { steps: unknown[] }).steps)
    : [];
  const clean = steps.map((s) => {
    const step = (s ?? {}) as { title?: unknown; elements?: unknown };
    const elements = (Array.isArray(step.elements) ? step.elements : []).map((el) => {
      const { id: _id, ...rest } = (el ?? {}) as Record<string, unknown>;
      return rest;
    });
    return { title: typeof step.title === "string" ? step.title : "", elements };
  });
  return JSON.stringify({
    name: typeof prev.name === "string" ? prev.name : "",
    description: typeof prev.description === "string" ? prev.description : "",
    schema: { steps: clean },
  }).slice(0, 60_000);
}

export const generateFormFromUpload = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: {
    fileDataUrl?: string;   // legacy single-file input
    fileName?: string;
    files?: Array<{ dataUrl: string; name?: string }>;  // multiple files
    notes?: string;
    /** A draft the AI produced earlier in this session, to be revised rather than restarted. */
    previous?: { name?: string; description?: string; schema?: unknown };
    /** What to change in `previous`. */
    changes?: string;
  }) => i ?? {})
  .handler(async ({ data }) => {
    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) throw new Error("LOVABLE_API_KEY is not configured");

    const files: Array<{ dataUrl: string; name?: string }> = [];
    if (data.files?.length) files.push(...data.files);
    if (data.fileDataUrl) files.push({ dataUrl: data.fileDataUrl, name: data.fileName });

    const notes = (data.notes ?? "").trim().slice(0, MAX_INSTRUCTION_CHARS);
    const changes = (data.changes ?? "").trim().slice(0, MAX_INSTRUCTION_CHARS);
    const previous = changes && data.previous ? draftForPrompt(data.previous) : "";

    if (!files.length && !notes) {
      throw new Error("Upload a photo/PDF or describe the form you want.");
    }

    const userContent: any[] = [];
    const parts: string[] = [];
    if (files.length > 1) {
      parts.push("Combine the attached forms into ONE cohesive form. Merge duplicate questions and keep a logical order.");
    } else if (files.length === 1) {
      parts.push("Convert the attached form into the JSON schema.");
    } else {
      parts.push("Write a new medical / consultation form from the instructions below.");
    }
    if (notes) parts.push(`INSTRUCTIONS FROM THE PRACTITIONER (follow every point exactly):\n${notes}`);
    if (previous) {
      parts.push(
        `You already produced this draft:\n${previous}\n\nCHANGES REQUESTED (apply these and keep everything else in the draft exactly as it is):\n${changes}`,
      );
    }
    userContent.push({ type: "text", text: parts.join("\n\n") });

    for (const f of files) {
      const url = f.dataUrl;
      const mimeMatch = /^data:([^;]+);base64,/.exec(url);
      const mime = mimeMatch?.[1] ?? "";
      if (mime.startsWith("image/")) {
        userContent.push({ type: "image_url", image_url: { url } });
      } else if (mime === "application/pdf") {
        userContent.push({
          type: "file",
          file: { filename: f.name || "form.pdf", file_data: url },
        });
      } else if (mime) {
        throw new Error(`Unsupported file type: ${mime}. Upload photos or PDFs.`);
      }
    }

    const res = await fetch(GATEWAY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Lovable-API-Key": apiKey },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userContent },
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (res.status === 402) throw new Error("AI credits exhausted. Add credits in workspace settings.");
    if (res.status === 429) throw new Error("AI rate limit hit. Try again shortly.");
    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      throw new Error(`AI request failed (${res.status}): ${txt.slice(0, 300)}`);
    }

    const body = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const raw = (body.choices?.[0]?.message?.content ?? "").trim()
      .replace(/^```json\s*/i, "").replace(/```$/, "");
    let parsed: any;
    try { parsed = JSON.parse(raw); }
    catch { throw new Error("AI returned malformed output. Try again."); }

    return sanitize(parsed);
  });
