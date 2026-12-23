#!/usr/bin/env node
/**
 * Fails when .dockerignore hides a file the container build needs.
 *
 * A broad ignore rule (for example a "secret" wildcard on every path) once
 * removed server/src/secrets.ts from the build context, and the failure only
 * showed up on the deployment server, after the image was already building.
 * This check applies the same matching rules Docker uses to the files the
 * build actually reads, so the mistake is caught locally.
 *
 * Usage: node scripts/check-build-context.mjs [ignore-file]
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { basename, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(fileURLToPath(new URL('..', import.meta.url)))
const ignoreFile = resolve(root, process.argv[2] ?? '.dockerignore')

/** Files the Dockerfile copies into the build stage and the build reads. */
const REQUIRED_FILES = [
  'package.json',
  'package-lock.json',
  'index.html',
  'vite.config.ts',
  'tsconfig.json',
  'tsconfig.app.json',
  'tsconfig.node.json',
  'src/main.tsx',
  'src/App.tsx',
  'src/index.css',
  'server/tsconfig.json',
]

/** Every file under these trees has to reach the image too. */
const REQUIRED_TREES = ['src', 'server/src']

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) walk(full, out)
    else out.push(relative(root, full).split('\\').join('/'))
  }
  return out
}

/**
 * Turns an ignore pattern into a regular expression: a single star stays
 * inside one path segment, a double star crosses directory boundaries.
 */
function globToRegExp(pattern) {
  let source = '^'
  for (let i = 0; i < pattern.length; i += 1) {
    const char = pattern[i]
    if (char === '*') {
      if (pattern[i + 1] === '*') {
        source += '.*'
        i += 1
      } else {
        source += '[^/]*'
      }
    } else if (char === '?') {
      source += '[^/]'
    } else {
      source += char.replace(/[.+^${}()|[\]\\]/g, '\\$&')
    }
  }
  return new RegExp(`${source}$`)
}

/**
 * Matches one path against one ignore pattern the way Docker does:
 * a pattern without a slash matches the basename at any depth, and a
 * leading double-star prefix matches zero or more directories.
 */
function matches(pattern, path) {
  if (pattern.startsWith('**/')) return matches(pattern.slice(3), path)

  const expression = globToRegExp(pattern)
  if (pattern.includes('/')) {
    if (expression.test(path)) return true
  } else if (expression.test(basename(path))) {
    return true
  }

  // A pattern may also cover a directory and everything under it.
  if (path.startsWith(`${pattern}/`)) return true

  return false
}

let patterns
try {
  patterns = readFileSync(ignoreFile, 'utf8')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#') && !line.startsWith('!'))
} catch {
  console.log(`SKIP  no ${relative(root, ignoreFile)}`)
  process.exit(0)
}

const required = [...REQUIRED_FILES]
for (const tree of REQUIRED_TREES) {
  required.push(...walk(join(root, tree)))
}

const hidden = []
for (const file of required) {
  const pattern = patterns.find((candidate) => matches(candidate, file))
  if (pattern) hidden.push(`${file} <- ${pattern}`)
}

if (hidden.length > 0) {
  console.error('FAIL  the ignore file hides files the container build needs:')
  for (const entry of hidden) console.error(`        ${entry}`)
  process.exit(1)
}

console.log(`PASS  ${relative(root, ignoreFile)} keeps all ${required.length} build inputs`)
