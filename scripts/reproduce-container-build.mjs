#!/usr/bin/env node
/**
 * Reproduces the container build locally.
 *
 * Copies the repository the way Docker would, honouring .dockerignore, into
 * a scratch directory and runs the same build the image runs. This catches
 * "the image fails on the server but builds fine here" problems, which is
 * exactly how a missing source file slipped through once.
 *
 * Usage: node scripts/reproduce-container-build.mjs [target-dir] [ignore-file]
 */
import {
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
} from 'node:fs'
import { basename, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

const root = resolve(fileURLToPath(new URL('..', import.meta.url)))
const target = resolve(process.argv[2] ?? join(root, '.foxora/scratch/container-build'))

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

function matches(pattern, path) {
  if (pattern.startsWith('**/')) return matches(pattern.slice(3), path)
  const expression = globToRegExp(pattern)
  if (pattern.includes('/')) {
    if (expression.test(path)) return true
  } else if (expression.test(basename(path))) {
    return true
  }
  if (path.startsWith(`${pattern}/`)) return true
  return false
}

const rules = readFileSync(resolve(root, process.argv[3] ?? '.dockerignore'), 'utf8')
  .split('\n')
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith('#') && !line.startsWith('!'))

const SKIP_DIRS = new Set(['.git'])

function copyTree(dir) {
  for (const entry of readdirSync(dir)) {
    if (SKIP_DIRS.has(entry)) continue
    const full = join(dir, entry)
    const rel = relative(root, full).split('\\').join('/')

    // Never copy the scratch target into itself.
    if (full === target) continue

    const stat = lstatSync(full)

    // Symlinks are not part of the build input.
    if (stat.isSymbolicLink()) continue

    if (stat.isDirectory()) {
      // A directory is skipped when any rule covers it or its name.
      if (rules.some((rule) => matches(rule, rel))) continue
      const destination = join(target, rel)
      mkdirSync(destination, { recursive: true })
      copyTree(full)
      continue
    }

    if (rules.some((rule) => matches(rule, rel))) continue
    const destination = join(target, rel)
    mkdirSync(join(destination, '..'), { recursive: true })
    cpSync(full, destination, { recursive: false })
  }
}

rmSync(target, { recursive: true, force: true })
mkdirSync(target, { recursive: true })
copyTree(root)

// Reuse the installed dependencies instead of reinstalling them.
const modules = join(target, 'node_modules')
if (!existsSync(modules)) {
  symlinkSync(join(root, 'node_modules'), modules, 'dir')
}

const build = spawnSync('npm', ['run', 'build'], {
  cwd: target,
  stdio: 'inherit',
  shell: false,
})

if (build.status !== 0) {
  console.error('FAIL  the container build does not succeed with the Docker context')
  process.exit(build.status ?? 1)
}

console.log('PASS  the container build succeeds with the Docker build context')
