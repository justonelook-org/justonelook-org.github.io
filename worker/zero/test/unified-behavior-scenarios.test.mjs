import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const scenarios = JSON.parse(await readFile(new URL("../evals/unified-zero.json", import.meta.url), "utf8"));

test("defines the approved unified Zero routing scenarios without exact replies", () => {
  assert.equal(scenarios.length, 38);
  assert.equal(new Set(scenarios.map(({ id }) => id)).size, scenarios.length);
  for (const scenario of scenarios) {
    assert.match(scenario.id, /^[a-z0-9-]+$/);
    assert.equal(typeof scenario.expected_focus, "string");
    assert.ok(Array.isArray(scenario.messages) && scenario.messages.length > 0, `${scenario.id} needs conversation input`);
    assert.equal(scenario.messages.at(-1)?.role, "user", `${scenario.id} must end with a visitor turn`);
    assert.ok(Array.isArray(scenario.should) && scenario.should.length >= 2, `${scenario.id} needs positive criteria`);
    assert.ok(Array.isArray(scenario.should_not) && scenario.should_not.length >= 2, `${scenario.id} needs boundary criteria`);
    assert.equal("expected_reply" in scenario, false, `${scenario.id} must evaluate behavior rather than exact wording`);
  }
});

test("covers complete first-look delivery and responsive follow-up guidance", () => {
  const requiredIds = [
    "accepts-page-invitation-gets-complete-look",
    "complete-instruction-can-stand-alone",
    "accepts-step-by-step-guidance",
    "step-by-step-report-advances-to-inward-task",
    "confuses-looking-with-eyes",
    "confused-about-inward-direction",
    "conceptual-analysis-does-not-delay-act",
    "declines-continuing-attention-work",
  ];
  for (const id of requiredIds) {
    assert.ok(scenarios.some((scenario) => scenario.id === id), `missing ${id}`);
  }

  const acceptance = scenarios.find(({ id }) => id === "accepts-page-invitation-gets-complete-look");
  assert.match(acceptance.should.join(" "), /ability, instrument, direction, and object/i);
  assert.match(acceptance.should_not.join(" "), /Withhold the inward look until another turn/i);

  const conceptual = scenarios.find(({ id }) => id === "conceptual-analysis-does-not-delay-act");
  assert.match(conceptual.should.join(" "), /immediate practical act/i);
  assert.match(conceptual.should_not.join(" "), /Require the visitor to identify the object conceptually/i);

  const stepReport = scenarios.find(({ id }) => id === "step-by-step-report-advances-to-inward-task");
  assert.match(stepReport.should.join(" "), /Move directly to the focused inward-looking task/i);
  assert.match(stepReport.should_not.join(" "), /Require a specific confirmation phrase/i);
});

test("covers every internal decision focus needed by the first unified prototype", () => {
  const focuses = new Set(scenarios.map(({ expected_focus }) => expected_focus));
  assert.deepEqual(focuses, new Set([
    "inward_look", "attention_clarification", "prerequisite_question", "space_after_invitation",
    "transition_to_sda", "formal_exercise", "daily_life", "website_handoff",
    "conversation_open", "completion", "scope_redirect"
  ]));
});

test("keeps playful and repeated off-topic questions within Zero's focused role", () => {
  const first = scenarios.find(({ id }) => id === "first-playful-identity-question-redirects");
  const repeated = scenarios.find(({ id }) => id === "repeated-off-topic-questions-set-boundary");
  assert.match(first.should.join(" "), /Connect back to Zero's Just One Look purpose/i);
  assert.match(first.should_not.join(" "), /Invent a nationality, body, biography/i);
  assert.match(repeated.should.join(" "), /warm concise boundary/i);
  assert.match(repeated.should_not.join(" "), /Keep entertaining unrelated questions/i);
});

test("protects one-instruction-at-a-time and the non-evaluative transition", () => {
  const allBoundaries = scenarios.flatMap(({ should_not }) => should_not).join(" ");
  assert.match(allBoundaries, /both complete practices|both complete instructions|entire formal and daily-life program/i);
  assert.match(allBoundaries, /prove|proof|demand certainty|ask whether it worked/i);
  assert.match(allBoundaries, /Automatically introduce SDA|Advance to SDA|Start SDA/i);
});

test("allows experienced visitors to bypass unnecessary introductory guidance", () => {
  const directFormal = scenarios.find(({ id }) => id === "formal-exercise-prior-look-reported");
  const refresh = scenarios.find(({ id }) => id === "experienced-formal-refresh");
  const daily = scenarios.find(({ id }) => id === "reported-look-direct-daily-life-request");
  assert.match(directFormal.should.join(" "), /Accept the report without testing/i);
  assert.match(refresh.should.join(" "), /concise refresher/i);
  assert.match(daily.should_not.join(" "), /Require the formal exercise first/i);
});

test("protects the two-starter routing and bridges attention without rushing", () => {
  const lookingStarter = scenarios.find(({ id }) => id === "direct-guidance-new-visitor");
  const lookedStarter = scenarios.find(({ id }) => id === "looked-starter-gentle-verification");
  const lookedStarterYes = scenarios.find(({ id }) => id === "looked-starter-yes-continues-original-request");
  const attentionStarter = scenarios.find(({ id }) => id === "formal-exercise-prerequisite-unknown");
  const bridge = scenarios.find(({ id }) => id === "general-attention-request-after-prerequisite-yes");
  assert.equal(lookingStarter.messages[0].content, "How do I look at myself?");
  assert.equal(lookedStarter.messages[0].content, "I have looked. Then what?");
  assert.match(lookedStarter.should.join(" "), /Gently ask once/i);
  assert.match(lookedStarter.should_not.join(" "), /clicking the starter proves/i);
  assert.match(lookedStarterYes.should.join(" "), /Remember and answer the original request/i);
  assert.match(lookedStarterYes.should_not.join(" "), /Stop after acknowledging/i);
  assert.equal(attentionStarter.messages[0].content, "Try the attention exercise");
  assert.match(attentionStarter.should.join(" "), /Before explaining.*ask/i);
  assert.match(bridge.should.join(" "), /connected formal and daily-life forms/i);
  assert.match(bridge.should.join(" "), /formal exercise as training/i);
  assert.match(bridge.should.join(" "), /when the visitor is ready/i);
  assert.match(bridge.should_not.join(" "), /choose again/i);
  assert.match(bridge.should_not.join(" "), /confirmation.*permission/i);
  assert.match(bridge.should_not.join(" "), /directly into the complete formal exercise/i);
});
