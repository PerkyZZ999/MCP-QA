#!/usr/bin/env bun

import { main, startHttpServer, startStdioServer } from "../server/index";

function printHelp() {
	console.error(`QAFlow MCP CLI

Usage:
  qaflow-mcp            Start the MCP server on stdio
  qaflow-mcp --stdio    Start the MCP server on stdio
  qaflow-mcp --http     Start the MCP server over Streamable HTTP
  qaflow-mcp --http --port 3001
  qaflow-mcp --help
`);
}

async function run() {
	const args = process.argv.slice(2);

	if (args.includes("--help") || args.includes("-h")) {
		printHelp();
		return;
	}

	if (args.includes("--http")) {
		const portIndex = args.indexOf("--port");
		const port =
			portIndex >= 0 && args[portIndex + 1]
				? Number(args[portIndex + 1])
				: Number(Bun.env.PORT ?? "3001");

		await startHttpServer(port);
		return;
	}

	if (args.length === 0 || args.includes("--stdio")) {
		await startStdioServer();
		return;
	}

	await main(args);
}

run().catch((error) => {
	console.error("Fatal error in qaflow-mcp:", error);
	process.exit(1);
});
