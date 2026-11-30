// Uploads the built site (dist/) to Hostinger over FTP.
// Usage: npm run deploy   (builds first, then runs this script)
//
// - Reads FTP details from .env.deploy (see .env.deploy.example).
// - Skips files that are already on the server with the same size,
//   so photos and videos are only uploaded when they change.
// - Uploads index.html last, so visitors never load a page whose
//   new JS/CSS files have not arrived yet.
// - Never deletes anything on the server.

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import { join, relative, posix } from 'node:path'
import { Client } from 'basic-ftp'

const root = new URL('..', import.meta.url).pathname
const distDir = join(root, 'dist')
const envFile = join(root, '.env.deploy')

if (!existsSync(envFile)) {
  console.error('Missing .env.deploy. Copy .env.deploy.example to .env.deploy and add your Hostinger FTP details.')
  process.exit(1)
}
if (!existsSync(join(distDir, 'index.html'))) {
  console.error('dist/ is missing. Run "npm run deploy" (it builds first).')
  process.exit(1)
}

const env = Object.fromEntries(
  readFileSync(envFile, 'utf8')
    .split('\n')
    .map(line => line.trim())
    .filter(line => line && !line.startsWith('#') && line.includes('='))
    .map(line => {
      const index = line.indexOf('=')
      return [line.slice(0, index).trim(), line.slice(index + 1).trim()]
    }),
)

for (const key of ['FTP_HOST', 'FTP_USER', 'FTP_PASSWORD']) {
  if (!env[key]) {
    console.error(`.env.deploy is missing ${key}.`)
    process.exit(1)
  }
}
const remoteRoot = env.FTP_REMOTE_DIR || '/public_html'

const listFiles = dir =>
  readdirSync(dir).flatMap(name => {
    const full = join(dir, name)
    return statSync(full).isDirectory() ? listFiles(full) : [full]
  })

const files = listFiles(distDir)
  .map(full => ({ full, rel: relative(distDir, full).split('\\').join('/'), size: statSync(full).size }))
  .sort((a, b) => (a.rel === 'index.html') - (b.rel === 'index.html'))

const client = new Client(60_000)
let uploaded = 0
let skipped = 0

try {
  await client.access({
    host: env.FTP_HOST,
    user: env.FTP_USER,
    password: env.FTP_PASSWORD,
    secure: env.FTP_SECURE !== 'false',
    secureOptions: { rejectUnauthorized: false },
  })
  console.log(`Connected to ${env.FTP_HOST}. Uploading to ${remoteRoot} ...`)

  let currentDir = null
  for (const file of files) {
    const remotePath = posix.join(remoteRoot, file.rel)
    const remoteDir = posix.dirname(remotePath)
    if (remoteDir !== currentDir) {
      await client.ensureDir(remoteDir)
      currentDir = remoteDir
    }
    const name = posix.basename(remotePath)

    let remoteSize = -1
    try {
      remoteSize = await client.size(name)
    } catch {
      // not on the server yet
    }

    if (remoteSize === file.size && file.rel !== 'index.html' && file.rel !== '.htaccess') {
      skipped += 1
      continue
    }
    await client.uploadFrom(file.full, name)
    uploaded += 1
    console.log(`  uploaded ${file.rel}`)
  }

  console.log(`\nDone. ${uploaded} file(s) uploaded, ${skipped} unchanged. Your site is live.`)
} catch (error) {
  console.error(`\nDeploy failed: ${error.message}`)
  process.exitCode = 1
} finally {
  client.close()
}
