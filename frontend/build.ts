import { bundle } from "jsr:@deno/emit@0.46.0";
import { join, dirname } from "https://deno.land/std@0.224.0/path/mod.ts";

const __dirname = dirname(new URL(import.meta.url).pathname);
const OUTPUT_DIR = join(__dirname, "..", "public");

async function buildJS() {
  console.log("Bundling TypeScript...");

  const entryPoint = new URL(join(__dirname, "src", "main.ts"), "file://").href;
  const { code } = await bundle(entryPoint);

  await Deno.writeTextFile(join(OUTPUT_DIR, "app.js"), code);
  console.log("✓ JS bundle written to public/app.js");
}

async function buildCSS() {
  console.log("Building Tailwind CSS...");

  const inputCSS = join(__dirname, "src", "style.css");
  const outputCSS = join(OUTPUT_DIR, "style.css");
  const configFile = join(__dirname, "tailwind.config.js");

  const command = new Deno.Command("npx", {
    args: [
      "--yes",
      "tailwindcss@3",
      "--input", inputCSS,
      "--output", outputCSS,
      "--minify",
      "--config", configFile,
    ],
    stderr: "piped",
    stdout: "piped",
  });

  const output = await command.output();

  if (!output.success) {
    const stderr = new TextDecoder().decode(output.stderr);
    const stdout = new TextDecoder().decode(output.stdout);
    throw new Error(`Tailwind CSS build failed:\n${stderr}\n${stdout}`);
  }

  console.log("✓ CSS written to public/style.css");
}

async function copyHTML() {
  console.log("Copying HTML...");

  const html = await Deno.readTextFile(join(__dirname, "index.html"));
  const updated = html
    .replace("./main.js", "/app.js")
    .replace("./style.css", "/style.css");

  await Deno.writeTextFile(join(OUTPUT_DIR, "index.html"), updated);
  console.log("✓ HTML written to public/index.html");
}

async function ensureOutputDir() {
  try {
    await Deno.stat(OUTPUT_DIR);
  } catch {
    await Deno.mkdir(OUTPUT_DIR, { recursive: true });
  }
}

async function build() {
  await ensureOutputDir();
  await Promise.all([buildJS(), buildCSS(), copyHTML()]);
  console.log("\nBuild complete!");
}

build().catch((err) => {
  console.error("Build failed:", err);
  Deno.exit(1);
});
