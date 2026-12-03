// Entry program for the make.fun "Boost make.fun's newest posts on X" bounty.
//
// What it does, and all it has to do: validate the repository's POSTS.json,
// then copy it byte for byte into the output directory. The house reads
// POSTS.json from the repository itself and scores the posts it names, so
// nothing this program writes is scored — but a program that exits with an
// error fails the entry before scoring, so a malformed POSTS.json is caught
// here, locally, with a clear message instead of at grading time.
//
// Runs on Node 22+ with the standard library only: no network, no clock,
// no files beyond POSTS.json in the bot directory and the output directory.

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

// A post address as X shows it: an x.com or twitter.com status URL whose
// final path segment is the numeric post id.
const POST_URL = /^https:\/\/(www\.|mobile\.)?(x\.com|twitter\.com)\/[^/]+\/status\/\d+\/?$/;

function validatePosts(raw: string): string[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    fail(`POSTS.json is not valid JSON: ${(err as Error).message}`);
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    fail('POSTS.json must be a JSON object of the form {"posts": [...]}');
  }
  const posts = (parsed as { posts?: unknown }).posts;
  if (!Array.isArray(posts)) {
    fail('POSTS.json must carry a "posts" array');
  }
  if (posts.length < 1 || posts.length > 4) {
    fail(`POSTS.json must name between 1 and 4 posts, but names ${posts.length}`);
  }
  // Every post must come from the one X account: the house refuses an entry
  // whose posts are not all by the same account as the first post, so check
  // the handle segment of each address here rather than at grading time.
  let handle: string | null = null;
  for (const post of posts) {
    if (typeof post !== 'string' || !POST_URL.test(post)) {
      fail(`POSTS.json names an address that is not an X post URL: ${String(post)}`);
    }
    const thisHandle = post.split('/')[3].toLowerCase();
    if (handle === null) {
      handle = thisHandle;
    } else if (thisHandle !== handle) {
      fail(`POSTS.json mixes X accounts: @${handle} and @${thisHandle}`);
    }
  }
  return posts as string[];
}

const source = join(BOT_DIR, 'POSTS.json');

let raw: string;
try {
  raw = readFileSync(source, 'utf8');
} catch (err) {
  fail(`POSTS.json could not be read from ${BOT_DIR}: ${(err as Error).message}`);
}

validatePosts(raw);

mkdirSync(OUTPUT_DIR, { recursive: true });
try {
  copyFileSync(source, join(OUTPUT_DIR, 'POSTS.json'));
} catch (err) {
  fail(`POSTS.json could not be copied to ${OUTPUT_DIR}: ${(err as Error).message}`);
}
