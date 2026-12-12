// PostToolUse hook: after Claude edits a .ts file in services/core, run the TypeScript compiler.
// Claude Code passes the event as JSON on stdin. Exit 2 = "show my stderr to Claude".
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const event = JSON.parse(readFileSync(0, 'utf8'));            // 0 = stdin
const file = (event.tool_input?.file_path ?? '').replaceAll('\\', '/'); // Windows sends backslashes

if (!file.includes('services/core/') || !file.endsWith('.ts')) {
    process.exit(0);                                             // not our file: nothing to check
}

const root = process.env.CLAUDE_PROJECT_DIR ?? event.cwd;      // where the session started
const core = join(root, 'services', 'core');
const tsc = join(core, 'node_modules', 'typescript', 'bin', 'tsc');
try {
    execFileSync(process.execPath, [tsc, '-p', core], { encoding: 'utf8', stdio: 'pipe' });
} catch (error) {
    const output = `${error.stdout ?? ''}${error.stderr ?? ''}`.trim();
    console.error(`Typecheck failed after editing ${file}. Fix these errors:\n${output}`);
    process.exit(2);
}