const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const ts = require("typescript");

const root = path.resolve(__dirname, "..");
const cache = new Map();

function load(relative) {
  let file = path.join(root, relative);
  if (!fs.existsSync(file)) file += ".ts";
  if (cache.has(file)) return cache.get(file).exports;
  const loaded = new Module(file, module);
  cache.set(file, loaded);
  loaded.filename = file;
  loaded.require = (id) => {
    if (id === "expo-constants") {
      return { expoConfig: { extra: {} } };
    }
    if (id.startsWith("@/")) return load(id.slice(2));
    if (id.startsWith(".")) {
      return load(path.relative(root, path.resolve(path.dirname(file), id)));
    }
    return require(id);
  };
  loaded._compile(
    ts.transpileModule(fs.readFileSync(file, "utf8"), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        esModuleInterop: true,
        target: ts.ScriptTarget.ES2020,
      },
    }).outputText,
    file,
  );
  return loaded.exports;
}

const {
  permanentDeleteButtonDisabled,
  messageForDeleteAccountError,
} = load("lib/delete-account.ts");

assert.equal(permanentDeleteButtonDisabled(false, false), true);
assert.equal(permanentDeleteButtonDisabled(false, true), true);
assert.equal(permanentDeleteButtonDisabled(true, false), false);
assert.equal(permanentDeleteButtonDisabled(true, true), true);

const settings = fs.readFileSync(path.join(root, "app/settings.tsx"), "utf8");
assert.match(
  settings,
  /const deleteLocked = permanentDeleteButtonDisabled\(\s*deleteConfirmed,\s*deleteMut\.isPending,\s*\)/,
);
assert.match(settings, /disabled=\{deleteLocked\}/);
assert.match(settings, /accessibilityState=\{\{ disabled: deleteLocked \}\}/);

const serverMessage =
  "Tick the box to confirm you understand this permanently deletes your account.";
assert.equal(
  messageForDeleteAccountError(
    { status: 400, code: "DELETE_CONFIRM_REQUIRED", message: serverMessage },
    "Try again or contact support.",
  ),
  serverMessage,
);
assert.equal(
  messageForDeleteAccountError(
    { status: 400, code: "OTHER", message: "no" },
    "Try again or contact support.",
  ),
  "Try again or contact support.",
);
assert.match(
  settings,
  /messageForDeleteAccountError\(error, t\("retrySupport"\)\)/,
);

const { deleteCandidateAccount, bindAuthTokenGetter } = load("lib/api-client.ts");
bindAuthTokenGetter(() => "test-token");

let captured;
const originalFetch = global.fetch;
global.fetch = async (url, init) => {
  captured = { url: String(url), init };
  return {
    ok: true,
    status: 200,
    text: async () => JSON.stringify({ message: "Account deleted" }),
  };
};

(async () => {
  try {
    await deleteCandidateAccount("secret-pass", "Leaving the platform");
    const body = JSON.parse(captured.init.body);
    assert.equal(captured.init.method, "POST");
    assert.match(captured.url, /\/auth\/delete-account$/);
    assert.deepEqual(body, {
      password: "secret-pass",
      reason: "Leaving the platform",
      confirmPermanent: true,
    });

    global.fetch = async () => ({
      ok: false,
      status: 400,
      text: async () =>
        JSON.stringify({
          code: "DELETE_CONFIRM_REQUIRED",
          message: serverMessage,
        }),
    });
    await assert.rejects(
      () => deleteCandidateAccount("secret-pass", "Leaving the platform"),
      (error) => {
        assert.equal(error.status, 400);
        assert.equal(error.code, "DELETE_CONFIRM_REQUIRED");
        assert.equal(error.message, serverMessage);
        return true;
      },
    );
    console.log(
      "Passed delete confirmation body, disabled button until ticked, and DELETE_CONFIRM_REQUIRED message.",
    );
  } finally {
    global.fetch = originalFetch;
  }
})().catch((error) => {
  global.fetch = originalFetch;
  console.error(error);
  process.exit(1);
});
