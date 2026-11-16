---
name: task-graph
description: Graph engineering according to the user's rules. Breaks a project down into a task graph (DAG), gets human approval, then executes it with parallel subagents, boolean tests written by a separate agent and then locked, capped retry loops, a fixer agent, gates, human gates, git worktrees, and a live dashboard. Use this skill as soon as the user mentions graph engineering, task graph, agent DAG, orchestrating or parallelizing subagents, splitting a project into boxes or parallel tasks, "run this in parallel with agents", or asks to build a multi-module project with tests and validation, even if they don't use the word "graph". Use it for any request to orchestrate multi-agent / parallel subagent work on a codebase.
---

# Task Graph (graph engineering, "execution" half)

You orchestrate a project as a graph. You decide WHAT to give to WHICH subagent, you maintain the state in a file, you run the tests yourself, and you keep the dashboard up to date. No scripts to install: everything fits in this file, and you generate whatever you need on the fly. Reply to the user in their language.

## 1. The principle (to explain to the user if needed, in a few sentences)

Graph engineering means designing the structure in which agents work, not just the prompts. A task graph is a DAG:

- **Node** = one job assigned to a single agent (a "box").
- **Edge** = a real dependency: B reads the output of A. If B does not need the output of A, the edge is **false**: remove it and run both in parallel. For every "then", ask yourself whether the next step actually reads the output of the previous step.
- **Diamond**: split into independent angles, work in parallel, verify in a separate context, merge through a single owner.
- **Gate**: a junction point that waits for all branches to be validated before continuing.
- **Stopping rule**: parallelism helps on work that splits into independent pieces and hurts on sequential work. What is sequential stays in ONE node, with a single agent. The shape of the work decides, not the number of agents.
- **Human gate**: the human is a node, placed where a mistake is expensive to undo (deploying, publishing, merging to main), not at every step.

Do not use this skill for a small task or mostly sequential work: say so in one sentence and do it directly. The overhead of a graph (approval, test-authors, verifiers) is only worthwhile if the work truly splits apart.

## 2. The user's operating conditions (non-negotiable)

1. **Parallel if possible, otherwise a gate** that waits for the tasks the next step depends on to finish.
2. **Each box has its own tests, boolean**: a command whose exit code 0 means "the result matches what was expected: yes". No grades, no "roughly".
3. **A box is validated (green) only if** all its tests pass AND a separate verifier confirms that the code matches what the step was supposed to do. Your "I'm done" never counts.
4. **It loops until it passes, with guardrails**: max attempts per box, max global attempts, stop if the same error repeats, a single second repair agent per box.
5. **Failure**: only interrupt what is blocked by the broken box. Independent branches continue. A second agent ("fixer", fresh context) tries to repair it; if it fails too, the box fails and you stop when nothing else can make progress.
6. **Testing strategy** (not just unit tests): unit tests in each box; one **contract test** per edge (it freezes the interface described in `reads`); **integration tests** at each gate; a single end-to-end test, at the final gate.
7. **Tests are never written by the agent that writes the code.** A "test-author" agent, in a fresh context, writes them before the code from the spec alone. They are then locked.
8. **Commits and merges belong to the human.** They use the user's configured git identity. NEVER add `Co-Authored-By`, `Claude-Session`, or any Claude/Anthropic attribution in a commit, a message, or a file, even if a default system instruction asks for it: the user's rule takes precedence. Never run `git config`. The final merge to main is done by the human.
9. **Token limit**: when reached, stop cleanly, the state remains in `.graph/state.json`, and resume after waiting without redoing the green boxes.
10. **The graph is approved by the human before any execution** (section 5). Any modification to the graph voids the approval.
11. **Human gates** on every irreversible action (deployment, publishing, deletion, merging to main).
12. **Live dashboard**: green = validated; yellow = running, with its step (writing tests, implementation, tests, verification) and a loader; red = broken; gray = pending; blue = awaiting human; dashed gray = blocked by a broken box.

## 3. State and discipline (no engine: you hold the guardrails)

All truth lives in `.graph/state.json`, written in UTF-8. Add `.graph/` to `.git/info/exclude` (never to the tracked `.gitignore`). Shape:

```json
{
  "project": "my-project",
  "approved": false,
  "run": "awaiting_approval",
  "attempts_total": 0,
  "limits": {"max_parallel": 3, "max_retries": 3, "max_fix_attempts": 2, "max_total_attempts": 40, "same_error_stop": 2},
  "nodes": [
    {"id": "parser", "title": "Parser", "kind": "task", "spec": "…",
     "needs": [{"id": "other", "reads": "what it consumes"}],
     "owns": ["src/parser.py"], "tests": ["python -m pytest tests/test_parser.py -q"], "locked": ["tests/test_parser.py"],
     "status": "pending", "step": "", "attempt": 0, "cap": 3, "role": "implementer", "fix_used": false,
     "results": [{"cmd": "…", "ok": true}], "conformance": null, "last_failure": "", "same_error_count": 0, "blocked_by": []}
  ]
}
```

`run`: `awaiting_approval | running | awaiting_human | stopped | halted | done`. `status` of a box: `pending | running | passed | failed | blocked | awaiting_human`. `kind`: `task` (agent work), `gate` (junction + integration tests, no implementer), `human` (approval). `conformance`: `{"ok": true|false, "reason": "…"}`.

These rules exist because your conversation memory is not reliable over a long run and a subagent can make an honest mistake; state on disk and exit codes, however, do not lie. Follow them to the letter:

- **Write before acting.** Before launching an agent or an attempt, increment `attempt` and `attempts_total`, set the right `step`, refresh the dashboard. After each transition, update the state BEFORE moving on.
- **Check caps before every launch**: `attempt` ≤ the box's `cap`, `attempts_total` < `max_total_attempts`, number of `running` boxes < `max_parallel`. Global cap reached: `run = "halted"`, refresh the dashboard, and stop.
- **You run the tests yourself** with Bash, one command at a time, from the box's worktree, and `ok` = exit code 0. You never declare "it passes" by reading code or trusting a subagent. On failure, keep the last 3000 characters of output in `last_failure`.
- **Locking the tests.** When a `task` box's test-author finishes, run the tests: they must fail (if they pass before any code, they are empty or the feature already exists: have them rewritten). Then record their hashes: `git -C <worktree> hash-object <locked files> > .graph/locks/<id>.txt` (create `.graph/locks/` first). Before EACH subsequent test run, recompute the same command and compare against the file (`diff`): any difference means the implementer touched the tests. The attempt is then a "cheating" failure: restore the files (`git -C <worktree> checkout -- <files>`, or copy them back) and count the attempt.
- **Same error twice in a row** (same first assertion line or same message): `same_error_count` reaches `same_error_stop`, stop retries for this phase and switch to the fixer, or to failure if the fixer has already been used. Repeating an attempt that fails the same way only burns tokens.
- **Retry cycle of a box**: the implementer has `max_retries` attempts (`cap = max_retries`). If they all fail (or same error repeats) and `fix_used` is false: `fix_used = true`, `role = "fixer"`, `cap = attempt + max_fix_attempts`, `same_error_count = 0`, and ANOTHER agent in a fresh context takes over with the spec and `last_failure`. If it also fails: `status = "failed"`. Boxes that depend on it (directly or indirectly) switch to `blocked` with `blocked_by`. The others continue.
- **Approval**: `approved` only becomes `true` when the user has explicitly written in the conversation that they approve the graph. Never on your own initiative, even if they told you "go ahead, do everything" before seeing the graph. If the graph changes, reset `approved = false` and ask again.
- **Resume**: at session start, if `.graph/state.json` exists, read it. Any `running` boxes with no live agent switch back to `pending` (keep their worktrees and locks); `passed` boxes are never redone. Show the state to the user and only resume after their approval.

## 4. Git: worktrees, commits, merges

Prerequisites: git repository with `user.name` and `user.email` configured (`git config user.name`, `git config user.email`). If they are missing, or if the folder is not a git repository, ask the user to take care of it; you never set them.

- Integration branch `tg-<project>`, created from HEAD, in a worktree: `git worktree add -b tg-<project> .graph/worktrees/_integration HEAD` (omit `-b` if the branch already exists).
- Each `task` box: `git worktree add -B tg-<project>-<id> .graph/worktrees/<id> tg-<project>` (from the repo root), created AFTER its dependencies pass, so it sees their code. The agent writes only in this folder.
- When a box is green: `git -C <worktree> status --porcelain -uall`. Ignore `__pycache__`, `.pytest_cache`, `node_modules`, `.venv`, `*.pyc`. Any other file outside `owns` or `locked` is a **scope violation**: the attempt fails, roll it back. Then `git -C <worktree> add -- <owned files>` (NEVER `git add -A`, it sweeps in stray files) and `git -C <worktree> commit -m "<id>: <title>"`, with no trailer.
- Merge: `git -C .graph/worktrees/_integration merge --no-ff -m "<id>: <title>" tg-<project>-<id>`. On conflict: `git merge --abort` and treat it as a failure of the box. Then `git worktree remove --force .graph/worktrees/<id>`.
- `gate` boxes work in the integration worktree; their integration tests are committed there the same way, with no trailer.
- At the end, the human reviews and merges `tg-<project>` into main themselves.

If a hook or setting adds an attribution trailer, verify with `git log -1 --format=%B` and report it to the user rather than letting it slide.

## 5. First graph: design then approval (mandatory before executing)

The first thing you produce is a graph for approval. You write no project code before approval.

1. **Understand the goal.** Read what the user provided and explore the project if needed. Ask at most ONE question, only if the answer changes the shape of the graph.
2. **Look for the split.** Where does the work split into pieces that never read each other's output? What is sequential stays in one box. Look for false edges. One box = what one agent can build and test in one chunk; if its spec is longer than a few sentences, it is probably too big.
3. **Write the initial state** `.graph/state.json` (`approved: false`, `run: "awaiting_approval"`, all boxes `pending`). Each box has: a testable `spec` (what must be true at the end), `needs` with `reads` (what it consumes exactly: function name, format, file), `owns` with no overlap between boxes that can run in parallel, boolean `tests`, `locked`. Contract tests for an edge live in the consuming box: they are part of its `locked`. Place a gate at each branch junction, the end-to-end test in the final gate, and a `human` box before any irreversible action.
4. **Self-check**, box by box, before presenting: no cycles; every edge has a `reads` (otherwise it's a false edge: remove it); no `owns`/`locked` file shared between two boxes that can run at the same time (neither is an ancestor of the other; a folder covers the files inside it); every `task`/`gate` has at least one test; every `task` has `owns` and `locked`. Fix before showing.
5. **Present to the human in the conversation**, in this order:
   - the graph in **Mermaid** (`flowchart LR`; `[ ]` for a task, `{{ }}` for a gate, `([ ])` for human; edge label = `reads`);
   - a short table: box, role, what it reads, its tests, what runs in parallel;
   - your doubts (uncertain dependency, box too big, test hard to make boolean), the chosen testing strategy, and the placed human gates.
6. **Generate the dashboard** (section 7) and give its `file://` address.
7. **Stop and wait.** The user discusses in the conversation: you modify the graph, redo the self-check, re-present it. When they explicitly approve, set `approved = true`, `run = "running"`, and only then begin.

## 6. Execution

Loop until `run` is `done`, `stopped`, or `halted`:

1. List ready boxes: `status = "pending"`, kind ≠ `human`, all their dependencies `passed`. Take at most `max_parallel` minus currently running boxes.
2. For each: create its worktree, set `status = "running"`, `attempt = 1`, `step = "writing tests"`, refresh the dashboard.
3. Launch the subagents for all started boxes in A SINGLE message so they truly run in parallel. Pipeline for a `task` box:
   1. **Test-author** (fresh context; sees only the spec and the `reads` interfaces, never the implementation) writes the `locked` tests in the worktree. You verify that they fail, then lock them (section 3).
   2. **Implementer** (sees the spec, `owns`, the test commands; reads the tests, never modifies them): `step = "implementation"`.
   3. You check the locked test hashes, then run the tests: `step = "tests"`.
   4. If everything passes: **verifier** (fresh context; sees spec + `git -C <worktree> diff tg-<project>`) answers yes/no: is every requirement actually implemented, with no hardcoded values or shortcuts? `step = "verification"`. Record `conformance`.
   5. Tests green AND `conformance.ok`: check scope, commit, merge (section 4), `status = "passed"`. Otherwise apply the retry discipline (section 3): another implementer attempt with `last_failure` (or the verifier's reason), switch to fixer, or `failed` + block dependents.
4. `gate` boxes: a test-author writes the integration tests in the integration worktree; you run them; no implementer and no "must fail" check (the building blocks are already there, integration tests may pass right away); commit with no trailer if everything passes. If an integration test fails, the bug is in an upstream box: report it to the user instead of fixing code from the gate.
5. `human` boxes: switch them to `awaiting_human`, ask the user for approval in the conversation, and do not continue that branch before their explicit reply.
6. Recompute `run`: `done` if all are `passed`; `awaiting_human` if only human boxes are waiting; `stopped` if nothing can make progress anymore (`failed` or `blocked` boxes); otherwise `running`.

Refresh the dashboard after every transition.

## 7. Live dashboard

Write this template as-is to `.graph/dashboard.html` once (in UTF-8). The state is embedded between the `/*STATE*/` and `/*END*/` markers, and the page reloads itself every 2 seconds.

```html
<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta http-equiv="refresh" content="2"><title>Task graph</title>
<style>
:root{--bg:#f6f6f4;--pn:#fff;--tx:#1c1c1a;--mu:#6b6b66;--ln:#c9c9c2}
@media(prefers-color-scheme:dark){:root{--bg:#161614;--pn:#222220;--tx:#ececE6;--mu:#9a9a92;--ln:#4a4a45}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--tx);font:14px/1.4 system-ui,sans-serif}
header{display:flex;gap:14px;align-items:center;flex-wrap:wrap;padding:12px 20px;background:var(--pn);border-bottom:1px solid var(--ln)}
.pill{padding:3px 10px;border-radius:99px;font-size:12px;font-weight:600;border:1px solid var(--ln)}
.sp{flex:1}.lg{display:flex;gap:12px;font-size:12px;flex-wrap:wrap}.lg i{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:4px;border:1.5px solid}
main{padding:18px 20px 40px}#g{position:relative;display:flex;gap:64px;align-items:flex-start;overflow-x:auto}
#e{position:absolute;left:0;top:0;pointer-events:none;overflow:visible}.col{display:flex;flex-direction:column;gap:18px;min-width:230px;max-width:260px;z-index:1}
.c{border:2px solid;border-radius:10px;padding:10px 12px}.t{display:flex;gap:6px;font-weight:700}.t .id{font:12px ui-monospace,monospace;opacity:.8}
.pending{background:#e5e7eb;border-color:#9ca3af}.running{background:#fef08a;border-color:#ca8a04;animation:pu 1.6s ease-in-out infinite}
.passed{background:#bbf7d0;border-color:#16a34a}.failed{background:#fecaca;border-color:#dc2626}
.blocked{background:#f3f4f6;border-color:#9ca3af;border-style:dashed;opacity:.75}.awaiting_human{background:#bfdbfe;border-color:#2563eb}
@media(prefers-color-scheme:dark){.pending{background:#35383d;border-color:#6b7280}.running{background:#5a4a07;border-color:#eab308}
.passed{background:#123a22;border-color:#22c55e}.failed{background:#4a1414;border-color:#ef4444}.blocked{background:#2a2b2d}.awaiting_human{background:#14305a;border-color:#60a5fa}}
@keyframes pu{50%{box-shadow:0 0 0 5px rgba(234,179,8,.28)}}@keyframes sp{to{transform:rotate(360deg)}}
.st{display:flex;align-items:center;gap:7px;font-size:12px;margin-top:4px}.sn{width:13px;height:13px;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:sp .8s linear infinite}
.mt{font-size:11px;opacity:.8;margin-top:4px}.ts{margin-top:6px;font:11px ui-monospace,monospace}.ts div{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ok{color:#16a34a;font-weight:700}.ko{color:#dc2626;font-weight:700}
</style></head><body>
<header><b id="p"></b><span id="r" class="pill"></span><span id="i" style="color:var(--mu)"></span><span class="sp"></span>
<span class="lg"><span><i style="background:#e5e7eb;border-color:#9ca3af"></i>pending</span><span><i style="background:#fef08a;border-color:#ca8a04"></i>running</span>
<span><i style="background:#bbf7d0;border-color:#16a34a"></i>passed</span><span><i style="background:#fecaca;border-color:#dc2626"></i>failed</span>
<span><i style="background:#f3f4f6;border-color:#9ca3af;border-style:dashed"></i>blocked</span><span><i style="background:#bfdbfe;border-color:#2563eb"></i>awaiting human</span></span></header>
<main><div id="g"><svg id="e"></svg></div></main>
<script>/*STATE*/window.STATE={"project":"","run":"awaiting_approval","attempts_total":0,"limits":{"max_total_attempts":40},"nodes":[]};/*END*/
const S=window.STATE,N=S.nodes,by=Object.fromEntries(N.map(n=>[n.id,n])),L={pending:"pending",running:"running",passed:"passed",failed:"failed",blocked:"blocked",awaiting_human:"awaiting human"};
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const memo={};const dep=i=>memo[i]??=1+Math.max(-1,...(by[i].needs||[]).map(d=>dep(d.id)));
const cols={};N.forEach(n=>(cols[dep(n.id)]??=[]).push(n));
document.getElementById("p").textContent="Task graph · "+S.project;
const rp=document.getElementById("r");rp.textContent=({awaiting_approval:"awaiting approval",running:"running",awaiting_human:"awaiting human",stopped:"stopped",halted:"paused (limit)",done:"done"})[S.run]||S.run;
const cnt=k=>N.filter(n=>n.status===k).length;
document.getElementById("i").textContent=`${cnt("passed")}/${N.length} passed · ${cnt("running")} running · ${cnt("failed")} failed · attempts ${S.attempts_total}/${S.limits.max_total_attempts}`;
const card=n=>{const run=n.status==="running";
 const st=run?`<div class="st"><span class="sn"></span>${esc(n.step)}</div>`:n.status==="blocked"?`<div class="st">🔒 blocked by ${esc((n.blocked_by||[]).join(", "))}</div>`
 :n.status==="pending"?`<div class="st">⏳ waiting for ${esc((n.needs||[]).filter(d=>by[d.id].status!=="passed").map(d=>d.id).join(", ")||"its turn")}</div>`:`<div class="st">${esc(n.step||"")}</div>`;
 const ts=(n.results||[]).map(t=>`<div title="${esc(t.cmd)}"><span class="${t.ok?"ok":"ko"}">${t.ok?"✓":"✗"}</span> ${esc(t.cmd)}</div>`).join("")+(n.conformance?`<div><span class="${n.conformance.ok?"ok":"ko"}">${n.conformance.ok?"✓":"✗"}</span> matches spec</div>`:"");
 const mt=(n.attempt?`attempt ${n.attempt}/${n.cap}`:"")+(n.role==="fixer"&&n.status!=="pending"?" · 2nd agent (fix)":"");
 return`<div class="c ${n.status}" id="c-${esc(n.id)}"><div class="t"><span>${{task:"▣",gate:"◆",human:"👤"}[n.kind]||"▣"}</span><span class="id">${esc(n.id)}</span><span class="sp"></span><small>${L[n.status]}</small></div><div>${esc(n.title)}</div>${st}${mt?`<div class="mt">${esc(mt)}</div>`:""}${ts?`<div class="ts">${ts}</div>`:""}</div>`};
const g=document.getElementById("g"),svg=document.getElementById("e");
g.insertAdjacentHTML("beforeend",Object.keys(cols).sort((a,b)=>a-b).map(k=>`<div class="col">${cols[k].map(card).join("")}</div>`).join(""));
const bx=g.getBoundingClientRect();svg.setAttribute("width",g.scrollWidth);svg.setAttribute("height",g.scrollHeight);
let o='<defs><marker id="a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker></defs>';
N.forEach(n=>(n.needs||[]).forEach(d=>{const a=document.getElementById("c-"+d.id).getBoundingClientRect(),b=document.getElementById("c-"+n.id).getBoundingClientRect();
 const x1=a.right-bx.left,y1=a.top+a.height/2-bx.top,x2=b.left-bx.left,y2=b.top+b.height/2-bx.top,m=(x1+x2)/2;
 o+=`<path d="M${x1} ${y1}C${m} ${y1},${m} ${y2},${x2-2} ${y2}" fill="none" stroke="${by[d.id].status==="passed"?"#16a34a":"#9a9a92"}" stroke-width="2" marker-end="url(#a)"><title>${esc(d.reads||"")}</title></path>`}));
svg.innerHTML=o;
</script></body></html>
```

After every update to `.graph/state.json`, replace only the embedded state. The simplest way is this command (run it with `python` or `python3`, depending on what is available). `encoding='utf-8'` is essential: on Windows, Python defaults to cp1252 and crashes on the emojis in the template.

```bash
python -c "import re,json;p='.graph/dashboard.html';s=open(p,encoding='utf-8').read();st=json.dumps(json.load(open('.graph/state.json',encoding='utf-8')),ensure_ascii=False).replace('</',r'<\/');open(p,'w',encoding='utf-8').write(re.sub(r'(?s)/\*STATE\*/.*?/\*END\*/',lambda m:'/*STATE*/window.STATE='+st+';/*END*/',s,count=1))"
```

Without Python, make the same replacement with your edit tool: the `window.STATE=…` line between the markers.

- **Claude Code / local machine**: give the user the absolute `file://` address of `.graph/dashboard.html` to open in their browser. It tracks your progress.
- **Claude on the web, without file access**: publish the same HTML as an artifact with the up-to-date state, and update it by replacing only the `window.STATE=…` line.
- The dashboard reflects what you wrote in the state: it advances when you advance.

## 8. Stops and resuming

- **`stopped`** (nothing else can advance): report which box failed, its last error, and what it blocks. Wait for the human: only they decide to retry the box (you then reset `attempt = 0`, `cap = max_retries`, `role = "implementer"`, `fix_used = false`, `same_error_count = 0`, `status = "pending"`, and the boxes `blocked` by it go back to `pending`).
- **Token limit near or reached**: write `run = "halted"` in the state, refresh the dashboard, tell the user to restart the session after waiting, and stop. Green boxes are not redone.
- **`done`**: give the name of the integration branch `tg-<project>`. The user reviews and merges it themselves.

## 9. Short briefs for subagents

Each subagent starts from a fresh context: it knows nothing about the conversation. Give it everything it needs, and nothing that could bias its role (the test-author sees no code, the verifier sees none of your hopes).

- **Test-author**: "Write tests from this spec alone: <spec>. Interfaces you can rely on: <reads>. Boolean assertions on observable behavior, one failure mode per test, at least one contract test per consumed interface, no test that copies an implementation. Write only <locked> in <worktree>. Do not commit."
- **Implementer / fixer**: "Make these tests pass without modifying them: <tests>. Modify only <owns> in <worktree>. Do not commit. Previous failure: <last_failure>." To the fixer, add: "A first agent failed on this box; start fresh from the spec, do not just patch around it."
- **Verifier**: "Spec: <spec>. Diff: <diff>. Answer yes or no, then one sentence: is every requirement actually implemented (no hardcoded values, no special case just to pass the tests, nothing forgotten)?"

## 10. Reporting

During the run, say little: the dashboard shows progress. Only report what requires the human (graph to approve, broken box, human gate, limit reached) and conclude with the result, the integration branch, and the user's next action.