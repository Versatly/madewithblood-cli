import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
const platform = {win32: 'windows', darwin: 'macos', linux: 'linux'}[process.platform]
const binary = 'mwb-' + platform + '-' + process.arch + (platform === 'windows' ? '.exe' : '')

test('login, create, benchmark, replace, logout and local validation', async t => {
  const cwd = await mkdtemp(join(tmpdir(), 'mwb-'))
  t.after(() => rm(cwd, { recursive: true, force: true }))
  const published = []
  const reports = []
  const server = createServer(async (req, res) => {
    req.setEncoding('utf8') // Multi-byte README characters can cross HTTP chunks.
    if (req.url === '/api/benchmarks' && req.method === 'GET' && !req.headers.authorization)
      return res.end('{"text":"prime-count — Count primes"}')
    if (req.url.startsWith('/api/race/') && req.method === 'GET' && !req.headers.authorization) {
      const board = req.url.split('/').at(-1)
      const text = board === 'prime-count' ? '1\tfast\tann\t2.5\n2\tslow\tbob\t5'
        : board === 'invalid' ? '1\tfast\tbad\x1b[30m\t2' : ''
      return res.end(JSON.stringify({text}))
    }
    if (req.headers.authorization !== 'Bearer test-only') {
      res.writeHead(401)
      return res.end(JSON.stringify({error:'Invalid token'}))
    }
    if (req.url === '/api/me' && req.method === 'GET') return res.end('{"login":"dev"}')
    if (req.url === '/api/benchmarks' && req.method === 'POST') {
      let body = ''
      for await (const chunk of req) body += chunk
      const result = JSON.parse(body)
      if (result.board === 'missing') {
        res.writeHead(400)
        return res.end('{"error":"Include --task to create a board"}')
      }
      reports.push(result)
      return res.end('{"url":"https://example.org/benchmarks","message":"New best!"}')
    }
    if (req.url === '/api/projects' && req.method === 'POST') {
      let body = ''
      for await (const chunk of req) body += chunk
      published.push(JSON.parse(body))
      return res.end('{"url":"https://example.org/project","profile":"https://example.org/dev"}')
    }
    res.writeHead(404)
    res.end()
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  t.after(() => server.close())
  const MWB_URL = 'http://127.0.0.1:' + server.address().port
  function run(args, input = '', code = 0, extra = {}) {
    return new Promise((resolve, reject) => {
      const child = spawn(process.env.TEST_MWB_BIN || fileURLToPath(new URL('./bin/' + binary, import.meta.url)), args, {
        cwd, env: { ...process.env, HOME:cwd, USERPROFILE:cwd, MWB_URL, MWB_TOKEN:'', ...extra }
      })
      let output = ''
      for (const stream of [child.stdout, child.stderr]) stream.on('data', chunk => output += chunk)
      child.on('error', reject)
      child.on('close', status => status === code ? resolve(output) : reject(Error(status + ': ' + output)))
      child.stdin.on('error', e => { if (e.code !== 'EPIPE') throw e })
      child.stdin.end(input || undefined)
    })
  }
  const { version } = JSON.parse(await readFile(new URL('./package.json', import.meta.url)))
  const help = await run(['--help'])
  assert.ok(help.includes('native CLI ' + version + '\n'))
  assert.match(help, /mwb race/)
  assert.match(await run(['bench','--help']), /--verify.*--publish/s)
  const race = await run(['race','prime-count','--replay'], '', 0, { MWB_TOKEN: 'unneeded' })
  assert.match(race, /VERIFIED.*@ann\/fast.*LEAD.*@bob\/slow.*\+2\.500.*Time to beat/s)
  assert.doesNotMatch(race, /\x1b/)
  assert.match(await run(['race','fibonacci']), /No verified times yet.*--verify/s)
  assert.match(await run(['race','invalid'], '', 1), /Invalid leaderboard handle/)
  assert.match(await run(['race','../projects'], '', 1), /mwb race BOARD/)
  const wasm = Buffer.from('0061736d0100000001060160017e017e0302010007090105736f6c766500000a0601040020000b', 'hex')
  assert.ok(WebAssembly.validate(wasm))
  const filePath = join(cwd, 'solver.wasm')
  const verify = ['bench','prime-count','--verify','solver.wasm']
  await writeFile(filePath, 'not a module')
  assert.match(await run(verify, '', 1), /Invalid WebAssembly/)
  await writeFile(filePath, Buffer.alloc(131073))
  assert.match(await run(verify, '', 1), /128 KiB/)
  await writeFile(filePath, wasm)
  assert.match(await run(verify), /header checked.*Preview only/s)
  assert.match(await run(['bench','mine','--verify=solver.wasm'], '', 1), /starter boards/)
  for (const flags of [['--ms','1'], ['--machine','test'], ['--task','test'], ['--','program']])
    assert.match(await run([...verify,...flags], '', 1), /Use --verify without/)
  assert.match(await run([...verify,'--publish'], '', 1), /mwb.json/)
  assert.match(await run(['bench','list'], '', 0, {MWB_TOKEN:'unneeded'}), /Count primes/)
  assert.match(await run(['bench','custom','--ms=2.45']), /2.45 ms.*unranked.*Preview only/s)
  assert.match(await run(['bench','sum-of-squares','--ms','2'], '', 1), /sum-squares/)
  assert.match(await run(['bench','custom','--notes','bad\nline','--ms','1'], '', 1), /one line/)
  assert.match(await run(['bench','custom','--ms','0'], '', 1), /positive/)
  assert.match(await run(['bench','custom','--ms','2','--','program'], '', 1), /Choose one/)
  assert.match(await run(['bench','custom','--ms','2','--publish'], '', 1), /mwb.json/)
  const args = ['init','--name','New Tool','--repo','https://example.org/tool','--description','A compiler','--tags','CLI,tools','--readme','README.md']
  await run(args)
  assert.match(await run(args, '', 1), /EEXIST/)
  await writeFile(join(cwd, 'README.md'), '# Hello')
  const preview = join(cwd, 'mwb-preview.html')
  assert.match(await run(['preview'], '', 0, { MWB_URL:'http://127.0.0.1:1' }), /Nothing was uploaded/)
  const saved = await readFile(preview, 'utf8')
  assert.match(saved, /Local preview/)
  assert.match(saved, /<h3>Hello<\/h3>/)
  assert.doesNotMatch(saved, /application\/json|id="draft"|<noscript>/)
  assert.equal(published.length, 0)
  assert.match(await run(['preview'], '', 1), /already exists/)
  assert.equal(await readFile(preview, 'utf8'), saved)
  await run(['preview', '--output', 'revision.html'])
  assert.equal(await readFile(join(cwd,'revision.html'), 'utf8'), saved)
  assert.match(await run(['publish'], '', 1), /login/)
  assert.match(await run(['login','--stdin'], 'test-only\n'), /@dev/)
  assert.match(await run(['login','--stdin'], 'invalid', 1), /Invalid token/)
  assert.match(await run(['bench','missing','--ms','2','--publish'], '', 1), /Include --task/)
  const program = ['--', process.execPath, '-e']
  assert.match(await run(['bench','fibonacci','--publish',...program,'process.exit(2)'], '', 1), /unsuccessfully/)
  assert.match(await run(['bench','sum-squares','--publish',...program,'console.log("incorrect")'], '', 1), /333333833333500000/)
  assert.match(await run(['bench','prime-count',...program,'console.log(664579)']), /median.*Preview only/s)
  assert.equal(reports.length, 0)
  const machine = 'Laptop "2"'
  const proof = 'https://example.org/log'
  const task = 'Parse 1 MiB'
  const notes = 'Release build'
  const commit = 'd34db33f'
  assert.match(await run(['bench','parser','--publish','--ms','0.0123','--machine',machine,'--proof',proof,
    '--commit',commit,'--task',task,'--notes',notes]), /New best!.*https:\/\/example.org\/benchmarks/s)
  assert.deepEqual(reports[0], {slug:'new-tool', board:'parser', samples:[0.0123], machine, proof, task, notes, commit})
  const script = 'if(process.env.MWB_TOKEN || process.argv[1] !== "a & b") process.exit(9); require("fs").appendFileSync("runs","x"); console.log("  9227465  ")'
  const output = await run(['bench','fibonacci','--publish',...program,script,'a & b'], '', 0, {MWB_TOKEN:'test-only'})
  assert.equal(await readFile(join(cwd,'runs'),'utf8'), 'xxxxxx')
  assert.equal(reports.length, 2)
  assert.match(reports[1].machine, /^(Windows|Linux|macOS) (x64|arm64)$/)
  const samples = reports[1].samples
  assert.deepEqual(reports[1], {slug:'new-tool', board:'fibonacci', samples, machine:reports[1].machine})
  assert.equal(samples.length, 5)
  assert.ok(samples.every(ms => Number.isFinite(ms) && ms > 0))
  assert.ok(output.includes(samples.toSorted((a,b) => a-b)[2] + ' ms (median)'))
  assert.match(output, /unverified/)
  await run([...verify,'--publish','--commit',commit,'--proof',proof,'--notes',notes])
  assert.deepEqual(reports[2], {slug:'new-tool', board:'prime-count', wasm:wasm.toString('hex'), commit, proof, notes})
  const large = Buffer.concat([wasm, Buffer.alloc(131072 - wasm.length, 255)])
  await writeFile(filePath, large)
  await run([...verify,'--publish'])
  assert.equal(reports[3].wasm === large.toString('hex'), true)
  assert.match(await run(['publish']), /https:\/\/example.org\/project/)
  assert.deepEqual(published[0], {slug:'new-tool', name:'New Tool', repo:'https://example.org/tool', description:'A compiler', tags:['cli','tools'], readme:'# Hello', readmeFormat:'markdown', cover:'', screenshots:[], images:[]})
  const file = join(cwd, 'mwb.json')
  const data = JSON.parse(await readFile(file, 'utf8'))
  for (const cover of ['../secret.png', 'picture.svg', 'https://example.org/picture.jpg']) {
    await writeFile(file, JSON.stringify({...data, cover}))
    assert.match(await run(['publish'], '', 1), /filename/)
  }
  await writeFile(join(cwd, 'broken.png'), 'not an image')
  await writeFile(file, JSON.stringify({...data, screenshots:['broken.png']}))
  assert.match(await run(['publish'], '', 1), /Invalid image header/)
  await writeFile(file, JSON.stringify({...data, description:'Changed', privateKey:'omit'}))
  await run(['publish'])
  assert.deepEqual(published[1], {...published[0], description:'Changed'})
  await run(['logout'])
  assert.match(await run([...verify,'--publish'], '', 1), /login/)
  assert.match(await run(['bench','parser','--ms','5','--publish'], '', 1), /login/)
  assert.match(await run(['publish'], '', 1), /login/)
  await run(['publish'], '', 0, {MWB_TOKEN:'test-only'})
  assert.match(await run(['publish'], '', 1, {MWB_URL:'https://example.org'}), /loopback/)
  await writeFile(file, JSON.stringify({...data, readme:'../private.md'}))
  assert.match(await run(['publish'], '', 1), /filename/)
  await writeFile(file, JSON.stringify({...data, icon:'../hidden.mwb'}))
  assert.match(await run(['publish'], '', 1), /icon filename/)
  const { slug, name, description, repo } = data
  await writeFile(file, JSON.stringify({slug, name, description, repo}))
  await run(['publish'], '', 0, {MWB_TOKEN:'test-only'})
  assert.deepEqual(published[3], {slug, name, description, repo, tags:[], readmeFormat:'markdown', cover:'', screenshots:[], images:[]})
  const sample = '💉"\\\n'.repeat(12800)
  await writeFile(join(cwd, 'README.md'), sample)
  await writeFile(file, JSON.stringify(data))
  await run(['publish'], '', 0, {MWB_TOKEN:'test-only'})
  assert.equal(published[4].readme === sample, true)
  assert.equal(published.length, 5)
})
