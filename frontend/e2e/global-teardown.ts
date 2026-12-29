import { execFileSync } from 'node:child_process'
import path from 'node:path'

/** Delete the e2e-<hex>@example.com users the tests signed up. */
export default function globalTeardown(): void {
  execFileSync('uv', ['run', 'python', 'manage.py', 'delete_e2e_users'], {
    cwd: path.resolve(import.meta.dirname, '../../backend'),
    stdio: 'inherit',
  })
}
