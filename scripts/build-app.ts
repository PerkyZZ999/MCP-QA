export {};

const result = await Bun.build({
	entrypoints: ["./src/app/mcp-app.html"],
	compile: true,
	target: "browser",
	minify: true,
	outdir: "./dist",
});

if (!result.success) {
	for (const log of result.logs) {
		console.error(log);
	}

	process.exit(1);
}

for (const output of result.outputs) {
	console.error(`Built ${output.path}`);
}
