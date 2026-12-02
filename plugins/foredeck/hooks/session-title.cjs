#!/usr/bin/env node
// Names the Claude Code session after the Foredeck task it's working on, such as "F-787", and
// renames it when the session moves on to another task.
//
// Only SessionStart and UserPromptSubmit hooks can set a session's title, and a task is claimed
// by a tool call, so this works in two halves:
//
//   session-title.cjs claim   PostToolUse on the claim tools: remembers the key this session claimed.
//   session-title.cjs title   UserPromptSubmit: sets the title to that key when it changed. A prompt
//                             of "/foredeck:next F-12" names the session at once.
//
// So a claim made with no task named (pick_up_next_task) shows on the session's next prompt.
// The state is one small file per session, holding only the key. Nothing leaves the machine, and
// any failure is silent: a hook that can't name the session never gets in the agent's way.
'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

/** A task key: F-12 today, or a project's own prefix (F-787). */
const KEY = /^[A-Z][A-Z0-9]{0,9}-\d+$/;
const NEXT_PROMPT = /^\s*\/foredeck:next\s+([A-Za-z][A-Za-z0-9]{0,9}-\d+)(?=\s|$)/;

function toolName(name) {
  const s = String(name || '');
  const i = s.lastIndexOf('__');
  return i === -1 ? s : s.slice(i + 2);
}

/** The JSON body the Foredeck MCP server returned, from a PostToolUse tool_response. */
function payloadOf(response) {
  let blocks = response;
  if (typeof blocks === 'string') {
    try {
      blocks = JSON.parse(blocks);
    } catch {
      return undefined;
    }
  }
  if (blocks && !Array.isArray(blocks) && Array.isArray(blocks.content)) blocks = blocks.content;
  if (!Array.isArray(blocks)) return blocks && typeof blocks === 'object' ? blocks : undefined;
  // A "Foredeck notice:" line can come first, so take the first block that parses.
  for (const b of blocks) {
    if (!b || b.type !== 'text' || typeof b.text !== 'string') continue;
    try {
      const v = JSON.parse(b.text);
      if (v && typeof v === 'object') return v;
    } catch {
      // not JSON: a notice, or plain text
    }
  }
  return undefined;
}

/**
 * The key of the task a tool call claimed, or undefined. Same rule as the server's ClaimTracker:
 * pick_up_next_task that came back in_progress, or update_task / create_task that asked for
 * in_progress and got it, which for a sub-task is its parent's claim.
 */
function claimedKey(input) {
  const tool = toolName(input && input.tool_name);
  const args = (input && input.tool_input) || {};
  const body = payloadOf(input && input.tool_response);
  if (!body) return undefined;
  const task = 'task' in body ? body.task : body;
  if (!task || typeof task.key !== 'string' || !KEY.test(task.key)) return undefined;
  if (task.status !== 'in_progress') return undefined;
  if (tool === 'pick_up_next_task') return task.key;
  if ((tool === 'update_task' || tool === 'create_task') && args.status === 'in_progress') {
    // A sub-task's claim lives on its parent, so the session stays named after the parent.
    const parent = task.parent && task.parent.key;
    return typeof parent === 'string' && KEY.test(parent) ? parent : task.key;
  }
  return undefined;
}

/** The key named in "/foredeck:next F-12", or undefined. */
function promptKey(prompt) {
  const m = NEXT_PROMPT.exec(String(prompt || ''));
  return m ? m[1].toUpperCase() : undefined;
}

function stateDir(env) {
  // Claude Code sets CLAUDE_PLUGIN_DATA for plugin hooks; the fallback stays out of a shared /tmp.
  return path.join(env.CLAUDE_PLUGIN_DATA || path.join(os.homedir(), '.cache', 'foredeck'), 'foredeck-session-title');
}

function stateFile(env, sessionId) {
  const id = String(sessionId || '').replace(/[^A-Za-z0-9_-]/g, '');
  return id ? path.join(stateDir(env), `${id}.json`) : undefined;
}

function readState(file) {
  try {
    const s = JSON.parse(fs.readFileSync(file, 'utf8'));
    return s && typeof s === 'object' ? s : {};
  } catch {
    return {};
  }
}

function writeState(file, state) {
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  fs.writeFileSync(file, JSON.stringify(state), { mode: 0o600 });
}

/**
 * Runs one hook call. Returns what to print on stdout: the UserPromptSubmit output that sets the
 * title, or '' to change nothing.
 */
function run(mode, input, env = process.env) {
  const file = stateFile(env, input && input.session_id);
  if (!file) return '';
  const state = readState(file);

  if (mode === 'claim') {
    const key = claimedKey(input);
    if (key && key !== state.key) writeState(file, { ...state, key });
    return '';
  }

  if (mode !== 'title') return '';
  const named = promptKey(input && input.prompt);
  const key = named || state.key;
  // Title only when the task changed, so a name the person gives the session later stays.
  if (!key || key === state.titled) {
    if (named && named !== state.key) writeState(file, { ...state, key: named });
    return '';
  }
  writeState(file, { ...state, key, titled: key });
  if (input && input.session_title === key) return '';
  return JSON.stringify({ hookSpecificOutput: { hookEventName: 'UserPromptSubmit', sessionTitle: key } });
}

module.exports = { claimedKey, promptKey, payloadOf, run, stateFile };

if (require.main === module) {
  let raw = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (c) => (raw += c));
  process.stdin.on('end', () => {
    try {
      const out = run(process.argv[2], JSON.parse(raw || '{}'));
      if (out) process.stdout.write(out);
    } catch {
      // never block or fail the agent over a session name
    }
    process.exit(0);
  });
}
