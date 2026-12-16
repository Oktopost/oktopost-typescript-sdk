import { spawnSync } from 'node:child_process';
import {
  copyFile,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as prettier from 'prettier';
import { publint } from 'publint';
import { formatMessage } from 'publint/utils';
import ts from 'typescript';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');
const exportsSnapshotPath = join(here, 'exports.json');
const declarationsDir = join(here, 'declarations');
const enginesSnapshotPath = join(here, 'engines.json');
const updateExports = process.argv.includes('--update-exports');
const keepTarballIn = process.env.CHECK_PACKAGE_OUT;

const EXPECTED_FAILURES = [];

const DECLARED_NOT_EXPORTED = {
  oktopost: {
    BaseResource:
      'the base class of the resource classes, which are type exports; consumers reach resources through the client',
  },
};

const CHECKS = [
  'manifest',
  'engines',
  'attw',
  'publint',
  'exports',
  'declarations',
  'unexported',
  'smoke',
  'typecheck',
  'examples',
  'readme',
  'migration guide',
];

const RESOLUTION_MODES = {
  node16: {
    options: { module: 'node16', moduleResolution: 'node16' },
    extensions: ['.mts', '.cts'],
  },
  nodenext: {
    options: { module: 'nodenext', moduleResolution: 'nodenext' },
    extensions: ['.mts', '.cts'],
  },
  bundler: { options: { module: 'esnext', moduleResolution: 'bundler' }, extensions: ['.ts'] },
  node10: { options: { module: 'commonjs', moduleResolution: 'node10' }, extensions: ['.ts'] },
};

const CONSUMER_OPTIONS = {
  strict: true,
  exactOptionalPropertyTypes: true,
  skipLibCheck: false,
  noEmit: true,
  target: 'es2022',
  lib: ['es2022'],
  types: ['node'],
};

// The README, the migration guide and the examples collect lists with Array.fromAsync, which
// TypeScript declares in esnext.array; the package's own declarations still compile with es2022
// alone.
const SNIPPET_OPTIONS = { lib: ['es2022', 'esnext.array'] };

const MIGRATION_GUIDE = 'docs/migrating-to-3.md';
const OLD_VERSION_FENCE_MARKER = 'before';
const OLD_VERSION_FIRST_LINE = '// Before';
const COMPILED_LANGUAGES = ['ts', 'typescript'];
const UNCOMPILED_LANGUAGES = ['js', 'javascript', 'jsx', 'mjs', 'cjs', 'tsx', 'mts', 'cts'];

const DEPENDENCY_FIELDS = [
  'dependencies',
  'optionalDependencies',
  'peerDependencies',
  'bundleDependencies',
  'bundledDependencies',
];
const INSTALL_SCRIPTS = ['preinstall', 'install', 'postinstall'];
const DIFF_LINES_SHOWN = 200;

const problems = [];
const summaries = Object.fromEntries(CHECKS.map((check) => [check, []]));

function problem(check, key, message) {
  problems.push({ check, key, message });
}

function run(command, args, cwd = root) {
  const result = spawnSync(command, args, { cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (result.error) throw result.error;
  return result;
}

function npm(args, cwd) {
  const result = run('npm', args, cwd);
  if (result.status !== 0) {
    throw new Error(`npm ${args.join(' ')} failed (exit ${result.status}):\n${result.stderr}`);
  }
  return result.stdout;
}

function sameList(a, b) {
  return a.length === b.length && a.every((value, i) => value === b[i]);
}

function listDiff(expected, actual) {
  const missing = expected.filter((name) => !actual.includes(name)).map((name) => `-${name}`);
  const extra = actual.filter((name) => !expected.includes(name)).map((name) => `+${name}`);
  return [...missing, ...extra].join(' ');
}

function entrySlug(entry) {
  return entry.replaceAll('/', '-');
}

function formatDiagnostics(diagnostics, cwd) {
  return ts
    .formatDiagnostics(diagnostics, {
      getCanonicalFileName: (fileName) => fileName,
      getCurrentDirectory: () => cwd,
      getNewLine: () => '\n',
    })
    .trim();
}

async function writeTsconfig(dir, name, options, files) {
  const path = join(dir, name);
  const compilerOptions = { ...CONSUMER_OPTIONS, ...options };
  await writeFile(path, `${JSON.stringify({ compilerOptions, files }, null, 2)}\n`);
  return path;
}

function compile(tsconfigPath) {
  const parsed = ts.getParsedCommandLineOfConfigFile(
    tsconfigPath,
    {},
    {
      ...ts.sys,
      onUnRecoverableConfigFileDiagnostic: (diagnostic) => {
        throw new Error(formatDiagnostics([diagnostic], dirname(tsconfigPath)));
      },
    },
  );
  if (parsed.errors.length > 0) {
    throw new Error(formatDiagnostics(parsed.errors, dirname(tsconfigPath)));
  }
  const program = ts.createProgram({ rootNames: parsed.fileNames, options: parsed.options });
  const checked = program
    .getSourceFiles()
    .filter(
      (file) =>
        parsed.fileNames.includes(file.fileName) ||
        file.fileName.includes('/node_modules/oktopost/'),
    );
  const diagnostics = [
    ...program.getOptionsDiagnostics(),
    ...program.getGlobalDiagnostics(),
    ...checked.flatMap((file) => [
      ...program.getSyntacticDiagnostics(file),
      ...program.getSemanticDiagnostics(file),
    ]),
  ];
  return { program, diagnostics };
}

async function packTarball(workDir) {
  const output = npm(['pack', '--json', '--ignore-scripts', '--pack-destination', workDir], root);
  return join(workDir, JSON.parse(output)[0].filename);
}

async function installConsumer(workDir, tarball) {
  const consumerDir = join(workDir, 'consumer');
  await mkdir(consumerDir);
  const manifest = { name: 'consumer', private: true, type: 'module' };
  await writeFile(join(consumerDir, 'package.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  npm(
    [
      'install',
      tarball,
      '--offline',
      '--no-save',
      '--no-package-lock',
      '--ignore-scripts',
      '--no-audit',
      '--no-fund',
    ],
    consumerDir,
  );
  await symlink(join(root, 'node_modules', '@types'), join(consumerDir, 'node_modules', '@types'));
  return consumerDir;
}

function checkManifest(manifest) {
  for (const field of DEPENDENCY_FIELDS) {
    const value = manifest[field];
    const names = Array.isArray(value) ? value : Object.keys(value ?? {});
    if (value === true || names.length > 0) {
      problem(
        'manifest',
        field,
        `package.json "${field}": the package must not depend on anything`,
      );
    }
  }
  for (const script of INSTALL_SCRIPTS) {
    if (manifest.scripts?.[script] !== undefined) {
      problem('manifest', `scripts.${script}`, `package.json runs a "${script}" script on install`);
    }
  }
  summaries.manifest.push(`${manifest.name}@${manifest.version}`);
}

async function checkEngines({ engines = {} }) {
  if (updateExports) {
    await writeFile(enginesSnapshotPath, `${JSON.stringify(engines, null, 2)}\n`);
    console.log(`  wrote ${relative(root, enginesSnapshotPath)}`);
  }
  const recorded = JSON.stringify(JSON.parse(await readFile(enginesSnapshotPath, 'utf8')));
  const packed = JSON.stringify(engines);
  if (packed !== recorded) {
    problem(
      'engines',
      'engines',
      `package.json "engines" is ${packed}, ${relative(root, enginesSnapshotPath)} has ${recorded}; needing a newer Node.js is a breaking change, and --update-exports records the new value`,
    );
  }
  summaries.engines.push(packed);
}

function checkAttw(tarball) {
  const result = run(join(root, 'node_modules', '.bin', 'attw'), [tarball, '--format', 'json']);
  let report;
  try {
    report = JSON.parse(result.stdout);
  } catch {
    problem('attw', 'run', `attw printed no JSON (exit ${result.status}):\n${result.stderr}`);
    return;
  }
  const found = Object.values(report.problems ?? {}).flat();
  for (const p of found) {
    const key = [p.kind, p.entrypoint, p.resolutionKind].filter(Boolean).join(' ');
    problem('attw', key, key);
  }
  summaries.attw.push(`${found.length} reported`);
}

async function checkPublint(tarball) {
  const bytes = await readFile(tarball);
  const tarballBuffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const { messages, pkg } = await publint({
    pack: { tarball: tarballBuffer },
    level: 'suggestion',
    strict: true,
  });
  for (const message of messages) {
    const text = `${message.type}: ${formatMessage(message, pkg, { color: false })}`;
    if (message.type === 'suggestion') summaries.publint.push(text);
    else problem('publint', message.code, text);
  }
}

function isTypeOnlyExport(symbol) {
  return (symbol.declarations ?? []).some((declaration) =>
    ts.isTypeOnlyImportOrExportDeclaration(declaration),
  );
}

function declaredNames(statement) {
  if (ts.isVariableStatement(statement)) {
    return statement.declarationList.declarations.map((declaration) => declaration.name);
  }
  return statement.name ? [statement.name] : [];
}

function aliasTarget(checker, symbol) {
  return symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
}

function declaredExports(checker, moduleSymbol) {
  const values = [];
  const types = [];
  const exported = new Set();
  for (const symbol of checker.getExportsOfModule(moduleSymbol)) {
    const target = aliasTarget(checker, symbol);
    exported.add(target);
    const isValue = !isTypeOnlyExport(symbol) && (target.flags & ts.SymbolFlags.Value) !== 0;
    (isValue ? values : types).push(symbol.getName());
  }
  const files = (moduleSymbol.declarations ?? []).filter(ts.isSourceFile);
  return { values: values.sort(), types: types.sort(), exported, files };
}

function isChunkImport(statement) {
  return ts.isImportDeclaration(statement) && statement.moduleSpecifier.text.startsWith('.');
}

function topLevelStatement(node) {
  let statement = node;
  while (statement.parent && !ts.isSourceFile(statement.parent)) statement = statement.parent;
  return statement.parent ? statement : undefined;
}

// tsdown moves what both entries use into a shared chunk (`./errors.js`) and imports it under
// minified aliases that change from build to build, so the snapshot follows those imports.
function entryStatements(checker, entryFiles) {
  const entryFileNames = new Set(entryFiles.map((file) => file.fileName));
  const isChunk = (file) =>
    file.fileName.includes('/node_modules/oktopost/') && !entryFileNames.has(file.fileName);
  const included = new Set();
  const pending = [];
  const include = (statement) => {
    if (included.has(statement)) return;
    included.add(statement);
    pending.push(statement);
  };
  for (const file of entryFiles) {
    for (const statement of file.statements) if (!isChunkImport(statement)) include(statement);
  }
  const visit = (node) => {
    if (ts.isIdentifier(node)) {
      const symbol = checker.getSymbolAtLocation(node);
      for (const declaration of symbol ? (aliasTarget(checker, symbol).declarations ?? []) : []) {
        const statement = isChunk(declaration.getSourceFile()) && topLevelStatement(declaration);
        if (statement && !isChunkImport(statement)) include(statement);
      }
    }
    ts.forEachChild(node, visit);
  };
  while (pending.length > 0) visit(pending.pop());
  return [...included];
}

function unexportedNames(checker, statements, exported) {
  const names = [];
  for (const name of statements.flatMap(declaredNames)) {
    const symbol = checker.getSymbolAtLocation(name);
    if (symbol && !exported.has(symbol)) names.push(name.getText());
  }
  return names.sort();
}

function declarationsSnapshotPath(entry) {
  return join(declarationsDir, `${entrySlug(entry)}.d.ts`);
}

function statementGroup(statement) {
  if (ts.isImportDeclaration(statement) || ts.isImportEqualsDeclaration(statement)) return 0;
  if (ts.isExportDeclaration(statement) || ts.isExportAssignment(statement)) return 2;
  return 1;
}

function byCodeUnits(a, b) {
  if (a < b) return -1;
  return a > b ? 1 : 0;
}

async function normalizeDeclarations(statements, snapshotPath) {
  const printer = ts.createPrinter({ newLine: ts.NewLineKind.LineFeed, removeComments: true });
  const printed = statements.map((statement) => ({
    group: statementGroup(statement),
    name: declaredNames(statement)
      .map((name) => name.getText())
      .join(','),
    text: printer.printNode(ts.EmitHint.Unspecified, statement, statement.getSourceFile()),
  }));
  printed.sort((a, b) => a.group - b.group || byCodeUnits(a.name, b.name));
  const options = await prettier.resolveConfig(snapshotPath);
  return prettier.format(printed.map(({ text }) => text).join('\n'), {
    ...options,
    filepath: snapshotPath,
  });
}

async function readDeclaredExports(consumerDir, entries) {
  const dir = join(consumerDir, 'exports');
  await mkdir(dir);
  const files = { import: 'entries.mts', require: 'entries.cts' };
  const imports = entries.map((entry, i) => `import * as entry${i} from '${entry}';`);
  const reexport = `export { ${entries.map((_, i) => `entry${i}`).join(', ')} };`;
  for (const file of Object.values(files)) {
    await writeFile(join(dir, file), `${imports.join('\n')}\n${reexport}\n`);
  }
  const tsconfig = await writeTsconfig(
    dir,
    'tsconfig.json',
    RESOLUTION_MODES.nodenext.options,
    Object.values(files),
  );
  const { program } = compile(tsconfig);
  const checker = program.getTypeChecker();
  const declared = {};
  for (const [condition, file] of Object.entries(files)) {
    declared[condition] = {};
    const found = [];
    for (const statement of program.getSourceFile(join(dir, file)).statements) {
      if (!ts.isImportDeclaration(statement)) continue;
      const entry = statement.moduleSpecifier.text;
      const moduleSymbol = checker.getSymbolAtLocation(statement.moduleSpecifier);
      declared[condition][entry] = null;
      if (moduleSymbol) found.push({ entry, ...declaredExports(checker, moduleSymbol) });
    }
    const exportedByAnyEntry = new Set(found.flatMap(({ exported }) => [...exported]));
    for (const { entry, values, types, files: entryFiles } of found) {
      const statements = entryStatements(checker, entryFiles);
      declared[condition][entry] = {
        values,
        types,
        unexported: unexportedNames(checker, statements, exportedByAnyEntry),
        declarations: await normalizeDeclarations(statements, declarationsSnapshotPath(entry)),
      };
    }
  }
  return declared;
}

async function loadAtRuntime(consumerDir, entries) {
  const scripts = {
    import: [
      'smoke.mjs',
      'const m = await import(entry);',
      '(await import("node:url")).fileURLToPath(import.meta.resolve(entry))',
    ],
    require: ['smoke.cjs', 'const m = require(entry);', 'require.resolve(entry)'],
  };
  const loaded = {};
  for (const [condition, [file, load, resolveEntry]] of Object.entries(scripts)) {
    const source = [
      'const out = {};',
      'for (const entry of JSON.parse(process.argv[2])) {',
      `  ${load}`,
      `  out[entry] = { keys: Object.keys(m).sort(), file: ${resolveEntry}, version: m.SDK_VERSION };`,
      '}',
      'console.log(JSON.stringify(out));',
    ].join('\n');
    await writeFile(join(consumerDir, file), `${source}\n`);
    const result = run(process.execPath, [file, JSON.stringify(entries)], consumerDir);
    if (result.status !== 0) {
      problem(
        'smoke',
        `${condition} load`,
        `${condition} of the installed tarball failed:\n${result.stderr}`,
      );
      continue;
    }
    loaded[condition] = JSON.parse(result.stdout);
    const files = Object.entries(loaded[condition]).map(
      ([entry, { file }]) => `${entry} -> ${file.split('/node_modules/oktopost/')[1]}`,
    );
    summaries.smoke.push(`${condition}: ${files.join(', ')}`);
  }
  return loaded;
}

const WEBHOOK_ERRORS_SMOKE = [
  'const thrown = (fn) => { try { fn(); } catch (error) { return error; } };',
  "const secret = 'webhook-secret';",
  "const sign = (body) => createHmac('sha1', secret).update(body).digest('hex');",
  "const unverified = thrown(() => constructEvents('[]', undefined, secret));",
  "const emptySecret = thrown(() => verifyWebhookSignature('[]', sign('[]'), ''));",
  "const notArray = thrown(() => constructEvents('{}', sign('{}'), secret));",
  'console.log(JSON.stringify({',
  "  'OktopostWebhookSignatureError extends the OktopostError of oktopost':",
  '    unverified instanceof OktopostWebhookSignatureError && unverified instanceof OktopostError,',
  "  'an empty secret throws the OktopostConfigError of oktopost':",
  '    emptySecret instanceof OktopostConfigError,',
  "  'a verified body that is not an array throws the OktopostError of oktopost':",
  '    notArray instanceof OktopostError && !(notArray instanceof OktopostWebhookSignatureError),',
  "  'a verified array is returned':",
  `    JSON.stringify(constructEvents('[{"a":1}]', sign('[{"a":1}]'), secret)) === '[{"a":1}]',`,
  '}));',
];

const WEBHOOK_ERRORS_IMPORTS = {
  'webhook-errors.mjs': [
    "import { createHmac } from 'node:crypto';",
    "import { OktopostConfigError, OktopostError } from 'oktopost';",
    "import { OktopostWebhookSignatureError, constructEvents, verifyWebhookSignature } from 'oktopost/webhooks';",
  ],
  'webhook-errors.cjs': [
    "const { createHmac } = require('node:crypto');",
    "const { OktopostConfigError, OktopostError } = require('oktopost');",
    "const { OktopostWebhookSignatureError, constructEvents, verifyWebhookSignature } = require('oktopost/webhooks');",
  ],
};

async function checkWebhookErrors(consumerDir) {
  for (const [file, imports] of Object.entries(WEBHOOK_ERRORS_IMPORTS)) {
    const condition = file.endsWith('.mjs') ? 'import' : 'require';
    await writeFile(
      join(consumerDir, file),
      `${[...imports, ...WEBHOOK_ERRORS_SMOKE].join('\n')}\n`,
    );
    const result = run(process.execPath, [file], consumerDir);
    if (result.status !== 0) {
      problem('smoke', `${condition} webhook errors`, `${file} failed:\n${result.stderr}`);
      continue;
    }
    const failed = Object.entries(JSON.parse(result.stdout)).filter(([, holds]) => !holds);
    for (const [assertion] of failed) {
      problem('smoke', `${condition} ${assertion}`, `${condition}: not true that ${assertion}`);
    }
    if (failed.length === 0) summaries.smoke.push(`${condition}: webhook errors are the package's`);
  }
}

const NO_BUFFER_ACCOUNT = '001000000000001';
const NO_BUFFER_API_KEY = 'kéy-ключ-🔑';
const NO_BUFFER_ME = { Result: true, User: {}, Account: {} };

// Node's own Response needs Buffer, so the fetch answers with a plain object that has what the
// client reads.
const NO_BUFFER_SMOKE = [
  'const sent = [];',
  'const client = new Oktopost({',
  `  accountId: ${JSON.stringify(NO_BUFFER_ACCOUNT)},`,
  `  apiKey: ${JSON.stringify(NO_BUFFER_API_KEY)},`,
  '  maxRetries: 0,',
  '  fetch: async (url, init) => {',
  '    sent.push(init.headers.Authorization);',
  `    const text = async () => ${JSON.stringify(JSON.stringify(NO_BUFFER_ME))};`,
  '    return { ok: true, status: 200, headers: new Map(), text };',
  '  },',
  '});',
  'await client.me();',
  'console.log(JSON.stringify({ buffer: typeof globalThis.Buffer, authorization: sent[0] }));',
];

const NO_BUFFER_IMPORTS = {
  'no-buffer.mjs': ['delete globalThis.Buffer;', "const { Oktopost } = await import('oktopost');"],
  'no-buffer.cjs': [
    'delete globalThis.Buffer;',
    "const { Oktopost } = require('oktopost');",
    '(async () => {',
  ],
};

async function checkNoBuffer(consumerDir) {
  const credentials = `${NO_BUFFER_ACCOUNT}:${NO_BUFFER_API_KEY}`;
  const expected = `Basic ${Buffer.from(credentials, 'utf8').toString('base64')}`;
  for (const [file, imports] of Object.entries(NO_BUFFER_IMPORTS)) {
    const condition = file.endsWith('.mjs') ? 'import' : 'require';
    const lines = [...imports, ...NO_BUFFER_SMOKE];
    if (condition === 'require')
      lines.push('})().catch((error) => { console.error(error); process.exitCode = 1; });');
    await writeFile(join(consumerDir, file), `${lines.join('\n')}\n`);
    const result = run(process.execPath, [file], consumerDir);
    if (result.status !== 0) {
      problem('smoke', `${condition} without Buffer`, `${file} failed:\n${result.stderr}`);
      continue;
    }
    const { buffer, authorization } = JSON.parse(result.stdout);
    if (buffer !== 'undefined' || authorization !== expected) {
      problem(
        'smoke',
        `${condition} without Buffer`,
        `${condition}: with Buffer ${buffer}, sent Authorization ${authorization}, expected ${expected}`,
      );
      continue;
    }
    summaries.smoke.push(`${condition}: authenticates without Buffer`);
  }
}

const IMPORT_SPECIFIER =
  /\bfrom\s*["']([^"']+)["']|\bimport\s*\(\s*["']([^"']+)["']\s*\)|\brequire\s*\(\s*["']([^"']+)["']\s*\)|^\s*import\s*["']([^"']+)["']/gm;

const KEPT_OUT_OF_ENTRY = { oktopost: ['crypto', 'node:crypto'] };

async function bareImportsOf(file) {
  const seen = new Set();
  const bare = new Set();
  const visit = async (path) => {
    if (seen.has(path)) return;
    seen.add(path);
    for (const match of (await readFile(path, 'utf8')).matchAll(IMPORT_SPECIFIER)) {
      const specifier = match.slice(1).find((group) => group !== undefined);
      if (specifier.startsWith('.')) await visit(resolve(dirname(path), specifier));
      else bare.add(specifier);
    }
  };
  await visit(file);
  return [...bare].sort();
}

async function checkKeptOutOfEntries(loaded) {
  for (const [entry, kept] of Object.entries(KEPT_OUT_OF_ENTRY)) {
    for (const condition of ['import', 'require']) {
      const file = loaded[condition]?.[entry]?.file;
      if (file === undefined) continue;
      const imports = await bareImportsOf(file);
      for (const specifier of imports.filter((name) => kept.includes(name))) {
        problem(
          'smoke',
          `${condition} ${entry} imports ${specifier}`,
          `${entry} (${condition}) loads ${specifier}, which must stay out of it`,
        );
      }
      summaries.smoke.push(`${entry} ${condition} imports: ${imports.join(', ') || 'nothing'}`);
    }
  }
}

function checkExports(snapshot, declared, loaded, entries, version) {
  const snapshotEntries = Object.keys(snapshot).sort();
  if (!sameList(snapshotEntries, [...entries].sort())) {
    problem(
      'exports',
      'entries',
      `package entries: ${listDiff(snapshotEntries, [...entries].sort())}`,
    );
  }
  for (const entry of entries) {
    const expected = snapshot[entry] ?? { values: [], types: [] };
    summaries.exports.push(
      `${entry} ${expected.values.length} values ${expected.types.length} types`,
    );
    for (const condition of ['import', 'require']) {
      const fromDeclarations = declared[condition][entry];
      if (!fromDeclarations) {
        problem(
          'exports',
          `${condition} ${entry}`,
          `${entry} (${condition}): no declarations resolve`,
        );
      } else {
        for (const kind of ['values', 'types']) {
          if (!sameList(expected[kind], fromDeclarations[kind])) {
            const diff = listDiff(expected[kind], fromDeclarations[kind]);
            problem(
              'exports',
              `${condition} ${entry} ${kind}`,
              `${entry} declared ${kind} (${condition}): ${diff}`,
            );
          }
        }
      }
      const runtime = loaded[condition]?.[entry];
      if (!runtime) continue;
      if (!sameList(expected.values, runtime.keys)) {
        const diff = listDiff(expected.values, runtime.keys);
        problem(
          'exports',
          `${condition} ${entry} runtime`,
          `${entry} runtime values (${condition}): ${diff}`,
        );
      }
      if (expected.values.includes('SDK_VERSION') && runtime.version !== version) {
        problem(
          'smoke',
          `${condition} ${entry} SDK_VERSION`,
          `${entry} (${condition}): SDK_VERSION is ${runtime.version}, package.json says ${version}`,
        );
      }
    }
  }
}

function unifiedDiff(expectedPath, actualPath, actualLabel) {
  const label = relative(root, expectedPath);
  const { stdout } = run('diff', [
    '-u',
    '--label',
    label,
    '--label',
    actualLabel,
    expectedPath,
    actualPath,
  ]);
  const lines = stdout.trimEnd().split('\n');
  if (lines.length <= DIFF_LINES_SHOWN) return lines.join('\n');
  const more = lines.length - DIFF_LINES_SHOWN;
  return `${lines.slice(0, DIFF_LINES_SHOWN).join('\n')}\n... ${more} more lines; the packed text is in ${actualPath}`;
}

async function writeDeclarationsSnapshot(declared, entries) {
  await rm(declarationsDir, { recursive: true, force: true });
  await mkdir(declarationsDir);
  for (const entry of entries) {
    const declarations = declared.import[entry]?.declarations;
    if (declarations === undefined) continue;
    await writeFile(declarationsSnapshotPath(entry), declarations);
    console.log(`  wrote ${relative(root, declarationsSnapshotPath(entry))}`);
  }
}

async function checkDeclarations(workDir, declared, entries) {
  const expectedFiles = entries.map((entry) => basename(declarationsSnapshotPath(entry)));
  const present = await readdir(declarationsDir).catch(() => []);
  for (const file of present.filter((name) => !expectedFiles.includes(name)).sort()) {
    const path = relative(root, join(declarationsDir, file));
    problem('declarations', `extra ${file}`, `${path} belongs to no package entry`);
  }
  const dir = join(workDir, 'declarations');
  await mkdir(dir);
  for (const entry of entries) {
    const snapshotPath = declarationsSnapshotPath(entry);
    const expected = await readFile(snapshotPath, 'utf8').catch(() => undefined);
    if (expected === undefined) {
      problem('declarations', `missing ${entry}`, `${relative(root, snapshotPath)} does not exist`);
      continue;
    }
    for (const condition of ['import', 'require']) {
      const actual = declared[condition][entry]?.declarations;
      if (actual === undefined || actual === expected) continue;
      const actualPath = join(dir, `${condition}-${basename(snapshotPath)}`);
      await writeFile(actualPath, actual);
      const diff = unifiedDiff(snapshotPath, actualPath, `packed ${entry} (${condition})`);
      problem(
        'declarations',
        `${condition} ${entry}`,
        `${entry} (${condition}) declarations differ from ${relative(root, snapshotPath)}:\n${diff}`,
      );
    }
    summaries.declarations.push(`${entry} ${expected.split('\n').length - 1} lines`);
  }
}

function checkUnexported(declared, entries) {
  for (const entry of entries) {
    const conditions = ['import', 'require'];
    const names = [...new Set(conditions.flatMap((c) => declared[c][entry]?.unexported ?? []))];
    const kept = DECLARED_NOT_EXPORTED[entry] ?? {};
    for (const name of names.sort().filter((name) => !(name in kept))) {
      problem('unexported', `${entry} ${name}`, `${entry}: ${name} is declared but not exported`);
    }
    for (const name of Object.keys(kept).filter((name) => !names.includes(name))) {
      problem(
        'unexported',
        `${entry} ${name} kept`,
        `${entry}: ${name} is no longer declared; remove it from DECLARED_NOT_EXPORTED`,
      );
    }
    const keptNames = Object.keys(kept).filter((name) => names.includes(name));
    summaries.unexported.push(
      `${entry} ${names.length - keptNames.length}${keptNames.length ? `, not exported on purpose: ${keptNames.join(', ')}` : ''}`,
    );
  }
}

async function checkConsumerTypes(consumerDir, entries, snapshot) {
  const dir = join(consumerDir, 'imports');
  await mkdir(dir);
  for (const entry of entries) {
    const { values = [], types = [] } = snapshot[entry] ?? {};
    const names = [...values, ...types.map((name) => `type ${name}`)];
    const source = `import { ${names.join(', ')} } from '${entry}';\n`;
    for (const extension of ['.ts', '.mts', '.cts']) {
      await writeFile(join(dir, `${entrySlug(entry)}${extension}`), source);
    }
    for (const [mode, { options, extensions }] of Object.entries(RESOLUTION_MODES)) {
      const files = extensions.map((extension) => `${entrySlug(entry)}${extension}`);
      const name = `tsconfig.${mode}.${entrySlug(entry)}.json`;
      const { diagnostics } = compile(await writeTsconfig(dir, name, options, files));
      for (const diagnostic of diagnostics) {
        const text = formatDiagnostics([diagnostic], dir);
        problem('typecheck', `${mode} ${entry} TS${diagnostic.code}`, `${mode} ${entry}: ${text}`);
      }
    }
  }
  summaries.typecheck.push(`${Object.keys(RESOLUTION_MODES).join(', ')} x ${entries.join(', ')}`);
}

async function checkExamples(consumerDir) {
  const source = join(root, 'examples');
  const dir = join(consumerDir, 'examples');
  await mkdir(dir);
  const files = (await readdir(source)).filter((name) => name.endsWith('.ts')).sort();
  if (files.length === 0) {
    problem('examples', 'none', 'examples/ has no .ts files to compile');
    return;
  }
  for (const file of files) await copyFile(join(source, file), join(dir, file));
  const tsconfig = await writeTsconfig(
    dir,
    'tsconfig.json',
    { ...RESOLUTION_MODES.nodenext.options, ...SNIPPET_OPTIONS },
    files,
  );
  for (const diagnostic of compile(tsconfig).diagnostics) {
    problem('examples', `TS${diagnostic.code}`, `examples/${formatDiagnostics([diagnostic], dir)}`);
  }
  summaries.examples.push(`${files.length} files`);
}

function codeBlocks(markdown) {
  const lines = markdown.split('\n');
  const blocks = [];
  for (let i = 0; i < lines.length; i++) {
    const fence = /^\s*```\s*([^\s`]*)\s*(.*?)\s*$/.exec(lines[i]);
    if (!fence) continue;
    const firstLine = i + 2;
    const code = [];
    for (i++; i < lines.length && !/^\s*```\s*$/.test(lines[i]); i++) code.push(lines[i]);
    const [, language, marker] = fence;
    blocks.push({ firstLine, language: language.toLowerCase(), marker, code: code.join('\n') });
  }
  return blocks;
}

async function checkSnippets(check, { name, markdown, markers = [], consumerDir }) {
  const dir = join(consumerDir, basename(name, '.md'));
  await mkdir(dir);
  const blocks = codeBlocks(markdown);
  for (const { firstLine, language } of blocks) {
    if (UNCOMPILED_LANGUAGES.includes(language)) {
      const where = `${name}:${firstLine - 1}`;
      problem(check, 'language', `${where}: a "${language}" snippet is not compiled: use "ts"`);
    }
  }
  const snippets = blocks.filter(({ language }) => COMPILED_LANGUAGES.includes(language));
  for (const { firstLine, marker, code } of snippets) {
    const where = `${name}:${firstLine - 1}`;
    if (marker !== '' && !markers.includes(marker)) {
      problem(check, 'marker', `${where}: unknown snippet marker "${marker}"`);
    } else if ((marker === OLD_VERSION_FENCE_MARKER) !== code.startsWith(OLD_VERSION_FIRST_LINE)) {
      problem(
        check,
        'marker',
        `${where}: the marker "${OLD_VERSION_FENCE_MARKER}" and a first line "${OLD_VERSION_FIRST_LINE}" go together`,
      );
    }
  }
  const compiled = snippets.filter(({ marker }) => !markers.includes(marker));
  if (compiled.length === 0) {
    problem(check, 'none', `${name} has no \`\`\`ts snippets to compile`);
    return;
  }
  await copyFile(join(here, 'snippet-globals.d.ts'), join(dir, 'snippet-globals.d.ts'));
  const files = ['snippet-globals.d.ts'];
  const firstLineOf = new Map();
  for (const { firstLine, code } of compiled) {
    const file = `line-${firstLine}.ts`;
    await writeFile(join(dir, file), `${code}\nexport {};\n`);
    files.push(file);
    firstLineOf.set(join(dir, file), firstLine);
  }
  const tsconfig = await writeTsconfig(
    dir,
    'tsconfig.json',
    { ...RESOLUTION_MODES.nodenext.options, ...SNIPPET_OPTIONS },
    files,
  );
  for (const diagnostic of compile(tsconfig).diagnostics) {
    const message = ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n');
    const firstLine = diagnostic.file && firstLineOf.get(diagnostic.file.fileName);
    let where = diagnostic.file ? relative(dir, diagnostic.file.fileName) : name;
    if (firstLine !== undefined) {
      const { line, character } = diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start);
      where = `${name}:${firstLine + line}:${character + 1}`;
    }
    problem(check, `TS${diagnostic.code}`, `${where} TS${diagnostic.code}: ${message}`);
  }
  summaries[check].push(`${compiled.length} snippets`);
  if (compiled.length < snippets.length) {
    const skipped = snippets.length - compiled.length;
    summaries[check].push(`${skipped} marked ${markers.join(' or ')}, not compiled`);
  }
}

async function checkReadme(consumerDir) {
  const packed = join(consumerDir, 'node_modules', 'oktopost', 'README.md');
  await checkSnippets('readme', {
    name: 'README.md',
    markdown: await readFile(packed, 'utf8'),
    consumerDir,
  });
}

async function checkMigrationGuide(consumerDir) {
  await checkSnippets('migration guide', {
    name: MIGRATION_GUIDE,
    markdown: await readFile(join(root, MIGRATION_GUIDE), 'utf8'),
    markers: [OLD_VERSION_FENCE_MARKER],
    consumerDir,
  });
}

function settle() {
  const hits = new Map(EXPECTED_FAILURES.map((expected) => [expected, 0]));
  const failures = [];
  for (const p of problems) {
    const expected = EXPECTED_FAILURES.find((e) => e.check === p.check && e.key === p.key);
    if (expected) hits.set(expected, hits.get(expected) + 1);
    else failures.push(p);
  }
  const nowPassing = EXPECTED_FAILURES.filter((expected) => hits.get(expected) === 0);
  for (const check of CHECKS) {
    const failed = failures.some((p) => p.check === check);
    const detail = summaries[check].length ? ` (${summaries[check].join('; ')})` : '';
    console.log(`  ${failed ? 'FAIL' : 'ok  '} ${check}${detail}`);
  }
  for (const expected of EXPECTED_FAILURES) {
    if (hits.get(expected) > 0) {
      console.log(`  expected failure, ${expected.check}: ${expected.key} (${expected.reason})`);
    }
  }
  for (const expected of nowPassing) {
    console.error(
      `NOW PASSES ${expected.check}: ${expected.key}. Remove it from EXPECTED_FAILURES in ${relative(root, fileURLToPath(import.meta.url))}.`,
    );
  }
  for (const p of failures) console.error(`FAIL ${p.check}: ${p.message}`);
  return failures.length === 0 && nowPassing.length === 0;
}

async function main() {
  const workDir = await mkdtemp(join(tmpdir(), 'oktopost-check-package-'));
  let passed = false;
  try {
    const tarball = await packTarball(workDir);
    const consumerDir = await installConsumer(workDir, tarball);
    const manifest = JSON.parse(
      await readFile(join(consumerDir, 'node_modules', 'oktopost', 'package.json'), 'utf8'),
    );
    const subpaths = typeof manifest.exports === 'object' ? Object.keys(manifest.exports) : ['.'];
    const entries = subpaths.map((subpath) =>
      subpath === '.' ? manifest.name : `${manifest.name}/${subpath.slice(2)}`,
    );
    console.log(`check:package ${basename(tarball)}`);

    checkManifest(manifest);
    await checkEngines(manifest);
    checkAttw(tarball);
    await checkPublint(tarball);
    const declared = await readDeclaredExports(consumerDir, entries);
    const loaded = await loadAtRuntime(consumerDir, entries);
    await checkKeptOutOfEntries(loaded);
    await checkWebhookErrors(consumerDir);
    await checkNoBuffer(consumerDir);
    if (updateExports) {
      const snapshot = Object.fromEntries(
        entries.map((entry) => {
          const { values, types } = declared.import[entry] ?? { values: [], types: [] };
          return [entry, { values, types }];
        }),
      );
      const options = await prettier.resolveConfig(exportsSnapshotPath);
      const json = await prettier.format(JSON.stringify(snapshot, null, 2), {
        ...options,
        filepath: exportsSnapshotPath,
      });
      await writeFile(exportsSnapshotPath, json);
      console.log(`  wrote ${relative(root, exportsSnapshotPath)}`);
      await writeDeclarationsSnapshot(declared, entries);
    }
    const snapshot = JSON.parse(await readFile(exportsSnapshotPath, 'utf8'));
    checkExports(snapshot, declared, loaded, entries, manifest.version);
    await checkDeclarations(workDir, declared, entries);
    checkUnexported(declared, entries);
    await checkConsumerTypes(consumerDir, entries, snapshot);
    await checkExamples(consumerDir);
    await checkReadme(consumerDir);
    await checkMigrationGuide(consumerDir);

    passed = settle();
    if (passed && keepTarballIn) {
      await mkdir(keepTarballIn, { recursive: true });
      await copyFile(tarball, join(keepTarballIn, basename(tarball)));
      console.log(`  kept ${join(resolve(keepTarballIn), basename(tarball))}`);
    }
  } finally {
    if (passed) await rm(workDir, { recursive: true, force: true });
    else console.error(`The tarball and the consumer project are kept in ${workDir}`);
  }
  console.log(passed ? 'check:package passed' : 'check:package FAILED');
  process.exitCode = passed ? 0 : 1;
}

await main();
