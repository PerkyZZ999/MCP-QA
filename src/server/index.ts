import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { createServer } from "./create-server";

export async function startStdioServer() {
	const server = createServer();
	await server.connect(new StdioServerTransport());
	console.error("QAFlow server running on stdio");
}

export async function startHttpServer(port = Number(Bun.env.PORT ?? "3001")) {
	const httpServer = Bun.serve({
		port,
		async fetch(request) {
			const url = new URL(request.url);

			if (url.pathname !== "/mcp") {
				return new Response("Not found", { status: 404 });
			}

			const server = createServer();
			const transport = new WebStandardStreamableHTTPServerTransport({
				sessionIdGenerator: undefined,
				enableJsonResponse: true,
			});

			try {
				await server.connect(transport);
				return await transport.handleRequest(request);
			} catch (error) {
				console.error("MCP HTTP error:", error);

				return Response.json(
					{
						jsonrpc: "2.0",
						error: { code: -32603, message: "Internal server error" },
						id: null,
					},
					{ status: 500 },
				);
			}
		},
	});

	console.error(
		`QAFlow server listening on http://localhost:${httpServer.port}/mcp`,
	);

	return httpServer;
}

export async function main(argv = process.argv.slice(2)) {
	if (argv.includes("--stdio")) {
		await startStdioServer();
		return;
	}

	const portIndex = argv.indexOf("--port");
	const port =
		portIndex >= 0 && argv[portIndex + 1]
			? Number(argv[portIndex + 1])
			: Number(Bun.env.PORT ?? "3001");

	await startHttpServer(port);
}

if (import.meta.main) {
	main().catch((error) => {
		console.error("Fatal error in main():", error);
		process.exit(1);
	});
}
