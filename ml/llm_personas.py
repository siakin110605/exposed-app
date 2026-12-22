"""Step 1a: ask an LLM to write the synthetic people.

A pure random generator gives numbers that look alike and miss how real people differ (a sales
manager shares very different things online than a nurse or a retired teacher). So every person
is written by an LLM, from a "seed" that Python draws first:

  - occupation, age band, gender and country, drawn from fixed shares so the 5,000 people are
    diverse and not 5,000 variations of the same office worker,
  - how much the person shares online (low, medium or high).

For each seed the LLM returns a realistic persona: a short bio, what is public about them (the
same 8 exposures the app detects), two traits a scan cannot see (workload and comfort with
technology), whether they had security training, and how useful they would find each fix
that applies to them.

The answers are saved as they come back in ml/data/llm_personas/, so the rest of the pipeline
(ml/generate_data.py) runs without an API key and always gives the same result.

Usage:
    python ml/llm_personas.py --batches 2      (a small test: 2 batches of 20 people)
    python ml/llm_personas.py                  (all 250 batches, skips the ones already saved)

Needs OPENAI_API_KEY in ml/.env (never committed, see .gitignore).
"""

import argparse
import json
import os
import random
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

ROOT = Path(__file__).parent
RAW = ROOT / "data" / "llm_personas"
SEED = 42
N_PEOPLE = 5000
BATCH_SIZE = 20
MODEL = "gpt-6-luna"
# USD per 1M tokens (input, output), from the OpenAI pricing page, December 2026
PRICES = {"gpt-6-luna": (0.10, 0.50), "gpt-5.6-luna": (0.20, 1.20), "gpt-4o-mini": (0.15, 0.60)}

# Occupation groups and their share of the population. Each group lists example jobs; the LLM
# picks a concrete job title inside the group, so titles vary even within a group.
OCCUPATIONS = [
    ("office and administration (secretary, receptionist, office manager, clerk)", 9),
    ("finance and accounting (accountant, payroll officer, bank teller, financial analyst)", 7),
    ("sales and marketing (sales rep, account manager, social media manager, marketing executive)", 8),
    ("software and IT (developer, sysadmin, data analyst, IT support)", 7),
    ("human resources and recruiting", 3),
    ("management and executives (team lead, director, small business owner, CEO)", 5),
    ("healthcare (nurse, doctor, pharmacist, physiotherapist, dentist)", 7),
    ("education (school teacher, university lecturer, tutor, kindergarten teacher)", 6),
    ("public sector and municipal services", 5),
    ("retail and hospitality (shop assistant, waiter, hotel receptionist, chef)", 9),
    ("trades and logistics (electrician, driver, warehouse worker, technician, mechanic)", 8),
    ("legal and consulting (lawyer, paralegal, consultant)", 3),
    ("creative and media (designer, photographer, journalist, content creator)", 4),
    ("engineering and research (civil engineer, lab researcher, architect)", 4),
    ("university student", 7),
    ("retired", 5),
    ("freelancer or between jobs", 3),
]
AGE_BANDS = [("18-24", 13), ("25-34", 22), ("35-44", 22), ("45-54", 19), ("55-64", 15), ("65-80", 9)]
COUNTRIES = [("Greece", 45), ("Cyprus", 5), ("United Kingdom", 10), ("Germany", 10), ("Italy", 8),
             ("Spain", 7), ("France", 6), ("Netherlands", 5), ("Ireland", 4)]
GENDERS = [("woman", 49), ("man", 49), ("non-binary", 2)]
PRESENCE = [("low", 30), ("medium", 45), ("high", 25)]

FIX_DESCRIPTIONS = {
    "breach-email": "change the password that leaked in a data breach and turn on two-factor login (about 15 min)",
    "employer-public": "hide employer and job title from public social profiles (about 5 min)",
    "email-format": "ask IT to flag external senders and stop listing the work email publicly (about 4 min)",
    "phone-forum": "remove the phone number from public pages and forums (about 10 min)",
    "routine-location": "turn off location tags on public posts (about 3 min)",
    "manager-name": "remove posts that name the manager or colleagues (about 5 min)",
    "security-answers": "change security questions whose answers are in public posts (about 8 min)",
    "github-email": "hide the personal email in public code commits (about 4 min)",
}

SYSTEM = """You write realistic, diverse synthetic people for a cybersecurity research dataset.
None of them are real. Make each person believable and specific: their job, life stage and
habits should explain what they share online. Avoid repeating names, phrasing or life stories
inside a batch. Keep the bio under 30 words and the online habits under 25 words.

Exposures, exactly as a scan of public information would see them:
- unresolved_breaches: number of data breaches (0 to 5) where a leaked password is still in use.
  Most people have 0 to 2; people who reuse one password everywhere and sign up to many sites have more.
- employer_public: employer and job title visible on a public social profile (for example LinkedIn).
- work_email_exposed: the work email address format can be guessed (it appears on a public page)
  and the employer does not warn about external senders. Only possible if employer_public is true.
- phone_public: phone number on a public page (forum, marketplace ad, business page).
- routine_visible: a weekly routine can be worked out from public posts with location tags.
- manager_named: the manager or colleagues are named in public posts.
- personal_answers_public: pet name, birthday, mother's maiden name or similar in public posts.
- email_in_commits: personal email visible in public code commits (mostly developers and students in tech).

Hidden traits (a scan cannot see these):
- workload: 1 (relaxed) to 5 (constantly rushed, handles a lot of email)
- tech_comfort: 1 (struggles with technology) to 5 (very confident)
- security_training: had any phishing or security awareness training

Fix ratings: for every exposure that applies to the person, rate how useful they would find the
fix, from 1 (not useful to me) to 5 (very useful to me), from their own point of view: their time,
their worries, what they understand. Use null for fixes that do not apply. Fixes:
""" + "\n".join(f"- {k}: {v}" for k, v in FIX_DESCRIPTIONS.items()) + """

fix_comment: one short sentence, in the person's own voice, about the fix that matters most to them."""

BOOL_FIELDS = ["employer_public", "work_email_exposed", "phone_public", "routine_visible",
               "manager_named", "personal_answers_public", "email_in_commits", "security_training"]

PERSON_SCHEMA = {
    "type": "object",
    "additionalProperties": False,
    "properties": {
        "seed_id": {"type": "string"},
        "first_name": {"type": "string"},
        "age": {"type": "integer"},
        "job_title": {"type": "string"},
        "workplace": {"type": "string"},
        "bio": {"type": "string"},
        "online_habits": {"type": "string"},
        "unresolved_breaches": {"type": "integer"},
        **{f: {"type": "boolean"} for f in BOOL_FIELDS},
        "workload": {"type": "integer"},
        "tech_comfort": {"type": "integer"},
        "ratings": {
            "type": "object",
            "additionalProperties": False,
            "properties": {k: {"type": ["integer", "null"]} for k in FIX_DESCRIPTIONS},
            "required": list(FIX_DESCRIPTIONS),
        },
        "fix_comment": {"type": "string"},
    },
}
PERSON_SCHEMA["required"] = list(PERSON_SCHEMA["properties"])

RESPONSE_FORMAT = {
    "type": "json_schema",
    "json_schema": {
        "name": "personas",
        "strict": True,
        "schema": {
            "type": "object",
            "additionalProperties": False,
            "properties": {"people": {"type": "array", "items": PERSON_SCHEMA}},
            "required": ["people"],
        },
    },
}


def draw(rng, options):
    labels, weights = zip(*options)
    return rng.choices(labels, weights=weights, k=1)[0]


def draw_occupation(rng, age_band):
    """Occupation that fits the age: retired only from 55, mostly retired from 65, students mostly young."""
    if age_band == "65-80" and rng.random() < 0.7:
        return "retired"
    while True:
        occupation = draw(rng, OCCUPATIONS)
        if occupation == "retired" and age_band not in ("55-64", "65-80"):
            continue
        if occupation == "university student" and age_band not in ("18-24", "25-34", "35-44"):
            continue
        return occupation


def make_seeds():
    rng = random.Random(SEED)
    seeds = []
    for i in range(N_PEOPLE):
        age_band = draw(rng, AGE_BANDS)
        seeds.append({
            "seed_id": f"u{i:05d}",
            "occupation": draw_occupation(rng, age_band),
            "age_band": age_band,
            "gender": draw(rng, GENDERS),
            "country": draw(rng, COUNTRIES),
            "online_presence": draw(rng, PRESENCE),
        })
    return seeds


def load_key():
    env = ROOT / ".env"
    if env.exists():
        for line in env.read_text(encoding="utf-8-sig").splitlines():
            if line.strip().startswith("OPENAI_API_KEY="):
                os.environ["OPENAI_API_KEY"] = line.split("=", 1)[1].strip().strip('"')
    if not os.environ.get("OPENAI_API_KEY"):
        raise SystemExit("No OPENAI_API_KEY found in ml/.env")


def call(client, model, out, system, user, response_format, extra):
    if out.exists():
        return None
    for attempt in range(6):
        try:
            response = client.chat.completions.create(
                model=model,
                messages=[{"role": "system", "content": system}, {"role": "user", "content": user}],
                response_format=response_format,
            )
            people = json.loads(response.choices[0].message.content)["people"]
            usage = {"input": response.usage.prompt_tokens, "output": response.usage.completion_tokens}
            out.write_text(json.dumps({"model": model, **extra, "people": people, "usage": usage},
                                      ensure_ascii=False, indent=1), encoding="utf-8")
            return usage
        except Exception as error:  # rate limits and network errors: wait and try again
            wait = 2 ** attempt * 3
            print(f"  {out.name}: {type(error).__name__}: {str(error)[:160]} (retry in {wait}s)")
            time.sleep(wait)
    raise RuntimeError(f"{out.name} failed")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--batches", type=int, default=None, help="only the first N batches (for a test)")
    parser.add_argument("--model", default=MODEL)
    parser.add_argument("--workers", type=int, default=6)
    args = parser.parse_args()

    load_key()
    from openai import OpenAI
    client = OpenAI()

    jobs = []
    RAW.mkdir(parents=True, exist_ok=True)
    seeds = make_seeds()
    for i in range(0, N_PEOPLE, BATCH_SIZE):
        batch = seeds[i:i + BATCH_SIZE]
        user = "Write one person for each of these seeds. Keep seed_id, age inside the band, " \
               "and the given gender and country.\n" + json.dumps(batch, ensure_ascii=False, indent=1)
        jobs.append((RAW / f"batch_{i // BATCH_SIZE:03d}.json", SYSTEM, user, RESPONSE_FORMAT, {"seeds": batch}))
    if args.batches:
        jobs = jobs[:args.batches]

    tokens_in = tokens_out = done = 0
    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        futures = [pool.submit(call, client, args.model, *job) for job in jobs]
        for future in as_completed(futures):
            usage = future.result()
            done += 1
            if usage:
                tokens_in += usage["input"]
                tokens_out += usage["output"]
            if done % 10 == 0 or done == len(jobs):
                print(f"{done}/{len(jobs)} batches")

    price_in, price_out = PRICES.get(args.model, (0, 0))
    cost = tokens_in / 1e6 * price_in + tokens_out / 1e6 * price_out
    print(f"Tokens this run: {tokens_in:,} in, {tokens_out:,} out, about ${cost:.3f}")


if __name__ == "__main__":
    main()
